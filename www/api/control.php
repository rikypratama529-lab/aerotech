<?php
header('Content-Type: application/json; charset=utf-8');
$input = json_decode(file_get_contents('php://input'), true) ?: [];
$topic = $input['topic'] ?? '';
$value = (string)($input['value'] ?? '');
$allowed = [
  'polinela/udara/aeroprotect/kipas/set' => ['auto', 'on', 'off'],
  'polinela/udara/aeroprotect/buzzer/set' => ['on', 'off'],
  'polinela/udara/aeroprotect/kalibrasi' => ['1']
];
if (!isset($allowed[$topic]) || !in_array($value, $allowed[$topic], true)) {
  http_response_code(400);
  echo json_encode(['ok' => false, 'error' => 'Topik atau nilai tidak valid']);
  exit;
}
$host = getenv('MQTT_HOST') ?: 'mosquitto';
$port = (int)(getenv('MQTT_PORT') ?: 1883);
$fp = @fsockopen($host, $port, $errno, $errstr, 3);
if (!$fp) {
  http_response_code(502);
  echo json_encode(['ok' => false, 'error' => 'MQTT broker tidak terjangkau']);
  exit;
}
$enc = function($s){ return chr(($s >> 8) & 0xFF) . chr($s & 0xFF) . $s; };
$vh = $enc('MQTT') . chr(4) . chr(2) . chr(0) . chr(30);
$cid = 'php-ctrl-' . bin2hex(random_bytes(3));
fwrite($fp, chr(0x10) . chr(strlen($vh) + 2 + strlen($cid)) . $vh . $enc($cid));
fread($fp, 4);
$pay = $enc($topic) . $value;
fwrite($fp, chr(0x30) . chr(strlen($pay)) . $pay);
fwrite($fp, chr(0xE0) . chr(0x00));
fclose($fp);
echo json_encode(['ok' => true]);
