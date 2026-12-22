<?php
header('Content-Type: application/json; charset=utf-8');
$range = $_GET['range'] ?? '1h';
// Range => sampling window, about 60 points per chart.
$windows = ['15m' => '15s', '1h' => '1m', '6h' => '6m', '24h' => '24m'];
if (!is_string($range) || !isset($windows[$range])) $range = '1h';
$every = $windows[$range];

$url = getenv('INFLUX_URL') . '/api/v2/query?org=' . urlencode(getenv('INFLUX_ORG'));
$token = getenv('INFLUX_TOKEN');
$bucket = getenv('INFLUX_BUCKET');

$flux = <<<FLUX
from(bucket: "{$bucket}")
  |> range(start: -{$range})
  |> filter(fn: (r) => r._measurement == "aeroprotect_air")
  |> window(every: {$every})
  |> last()
  |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
  |> group()
  |> sort(columns: ["_time"], desc: false)
FLUX;

$ch = curl_init($url);
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_HTTPHEADER => [
    "Authorization: Token {$token}",
    "Content-Type: application/vnd.flux",
    "Accept: application/csv"
  ],
  CURLOPT_POSTFIELDS => $flux,
  CURLOPT_TIMEOUT => 5
]);
$csv = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($code !== 200 || $csv === false) {
  http_response_code(502);
  echo json_encode(['ok' => false, 'rows' => [], 'error' => 'InfluxDB tidak dapat dibaca']);
  exit;
}

$lines = array_values(array_filter(preg_split('/\r?\n/', trim($csv))));
$header = null;
$rows = [];
foreach ($lines as $line) {
  if (str_starts_with($line, '#')) continue;
  $cols = str_getcsv($line);
  if (!$header) { $header = $cols; continue; }
  if (count($cols) !== count($header)) continue;
  $rec = array_combine($header, $cols);
  if (!isset($rec['_time'])) continue;
  $rows[] = [
    'time' => $rec['_time'],
    'mq135_raw' => (int)($rec['mq135_raw'] ?? 0),
    'aqi' => (int)($rec['aqi'] ?? 0),
    'pm25' => (float)($rec['pm25'] ?? 0),
    'suhu' => (float)($rec['suhu'] ?? 0),
    'kelembapan' => (float)($rec['kelembapan'] ?? 0),
    'level' => (int)($rec['level'] ?? 0),
    'kipas' => ((int)($rec['kipas'] ?? 0)) === 1,
    'status' => $rec['status'] ?? 'BAIK'
  ];
}
echo json_encode(['ok' => true, 'rows' => $rows]);
