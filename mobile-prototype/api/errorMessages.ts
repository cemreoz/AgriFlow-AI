const EXACT_MESSAGES: Record<string, string> = {
  'Invalid email or password': 'E-posta veya parola hatalı.',
  'Email already registered': 'Bu e-posta adresi zaten kayıtlı.',
  'Could not validate credentials': 'Oturum doğrulanamadı. Lütfen tekrar giriş yapın.',
  'Greenhouse not found': 'Sera bulunamadı.',
  'Block not found': 'Blok bulunamadı.',
  'Tariff not found': 'Tarife bulunamadı.',
  'Recommendation not found': 'Öneri bulunamadı.',
  'Invalid recommendation status transition': 'Bu öneri durumu değiştirilemez.',
  'Only CSV files are allowed': 'Yalnızca CSV dosyaları yüklenebilir.',
  'CSV file exceeds 5 MB limit': 'CSV dosyası 5 MB sınırını aşıyor.',
  'Could not save measurement': 'Ölçüm kaydedilemedi.',
  'Invalid sensor_type': 'Sensör türü geçersiz.',
  'start_date must be before or equal to end_date': 'Başlangıç tarihi bitiş tarihinden sonra olamaz.',
  'CSV must be UTF-8 encoded': 'CSV dosyası UTF-8 kodlamasında olmalıdır.',
  'CSV header is missing': 'CSV başlık satırı eksik.',
  'CSV header is invalid': 'CSV başlık satırı geçersiz.',
  'CSV file is empty': 'CSV dosyası boş.',
  'Could not import measurements': 'Ölçümler içe aktarılamadı.',
  'Database unavailable': 'Veritabanına şu anda ulaşılamıyor.',
  'sensor_type is required': 'Sensör türü zorunludur.',
  'sensor_type is invalid': 'Sensör türü geçersiz.',
  'unit is required': 'Birim zorunludur.',
  'unit cannot be empty': 'Birim boş olamaz.',
  'value is required': 'Değer zorunludur.',
  'value must be numeric': 'Değer sayısal olmalıdır.',
  'recorded_at is required': 'Kayıt zamanı zorunludur.',
  'recorded_at must be ISO 8601': 'Kayıt zamanı ISO 8601 biçiminde olmalıdır.',
  'block_id is invalid': 'Blok kimliği geçersiz.',
  'block_id does not belong to this greenhouse': 'Blok bu seraya ait değil.',
  'full_name must be at least 2 characters': 'Ad soyad en az 2 karakter olmalıdır.',
  'email is invalid': 'E-posta adresi geçersiz.',
  'currency must be a 3-letter code': 'Para birimi 3 harfli kod olmalıdır.',
  'status cannot be null': 'Durum boş olamaz.',
  'Field required': 'Bu alan zorunludur.',
  'Not Found': 'Kayıt bulunamadı.',
  unauthorized: 'Oturum doğrulanamadı. Lütfen tekrar giriş yapın.',
}

const FIELD_LABELS: Record<string, string> = {
  name: 'Ad',
  location: 'Konum',
  crop_type: 'Ürün',
  growth_stage: 'Büyüme dönemi',
  area: 'Alan',
  status: 'Durum',
  unit: 'Birim',
  value: 'Değer',
  email: 'E-posta',
  password: 'Parola',
  full_name: 'Ad soyad',
  tariff_name: 'Tarife adı',
  tariff_type: 'Tarife türü',
  currency: 'Para birimi',
  unit_price: 'Birim fiyat',
  day_price: 'Gündüz fiyatı',
  peak_price: 'Puant fiyatı',
  night_price: 'Gece fiyatı',
  day_start: 'Gündüz başlangıcı',
  day_end: 'Gündüz bitişi',
  peak_start: 'Puant başlangıcı',
  peak_end: 'Puant bitişi',
}

function stripValueErrorPrefix(message: string): string {
  return message.replace(/^Value error,\s*/i, '').trim()
}

function translatePattern(message: string): string | null {
  const empty = message.match(/^([a-z_]+) cannot be empty$/)
  if (empty) {
    const label = FIELD_LABELS[empty[1]] ?? empty[1]
    return `${label} boş olamaz.`
  }

  const nullable = message.match(/^([a-z_]+) cannot be null$/)
  if (nullable) {
    const label = FIELD_LABELS[nullable[1]] ?? nullable[1]
    return `${label} boş olamaz.`
  }

  const minChars = message.match(/^String should have at least (\d+) characters$/)
  if (minChars) return `En az ${minChars[1]} karakter girin.`

  const maxChars = message.match(/^String should have at most (\d+) characters$/)
  if (maxChars) return `En fazla ${maxChars[1]} karakter girin.`

  if (message === 'Input should be greater than 0') return 'Değer 0’dan büyük olmalıdır.'
  if (message.startsWith('Input should be')) return 'Girilen değer geçersiz.'
  return null
}

export function translateApiMessage(message: string): string {
  const trimmed = message.trim()
  if (!trimmed) return 'İstek başarısız oldu.'
  const normalized = stripValueErrorPrefix(trimmed)
  return EXACT_MESSAGES[normalized] ?? translatePattern(normalized) ?? trimmed
}
