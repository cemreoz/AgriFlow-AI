import { Link, useRouter } from 'expo-router'
import { Leaf } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { ApiError } from '@/api/client'
import { Screen } from '@/components/layout/Screen'
import { Card } from '@/components/ui/Card'
import { FormField } from '@/components/ui/FormField'
import { colors, radius } from '@/constants/theme'
import { useAuth } from '@/context/AuthContext'

export default function RegisterScreen() {
  const { register } = useAuth()
  const router = useRouter()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async () => {
    setSubmitting(true)
    setError(null)
    try {
      await register(fullName.trim(), email.trim(), password)
      router.replace('/')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Kayıt tamamlanamadı.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Screen>
      <View style={styles.brand}>
        <View style={styles.logo}>
          <Leaf size={20} color="#fff" />
        </View>
        <View>
          <Text style={styles.title}>AgriFlow AI</Text>
          <Text style={styles.sub}>Yeni hesap oluşturun</Text>
        </View>
      </View>

      <Card>
        <FormField label="Ad soyad" value={fullName} onChangeText={setFullName} />
        <FormField
          label="E-posta"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <FormField label="Parola" value={password} onChangeText={setPassword} secureTextEntry />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={[styles.btn, submitting && styles.btnDisabled]} onPress={onSubmit} disabled={submitting}>
          <Text style={styles.btnText}>{submitting ? 'Kayıt yapılıyor...' : 'Kayıt ol'}</Text>
        </Pressable>
        <Link href={'/login' as never} style={styles.link}>
          Zaten hesabınız var mı? Giriş yapın
        </Link>
      </Card>
    </Screen>
  )
}

const styles = StyleSheet.create({
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
    marginTop: 24,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textMain,
  },
  sub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  error: {
    color: colors.critical,
    fontSize: 13,
    marginBottom: 10,
  },
  btn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnDisabled: {
    opacity: 0.7,
  },
  btnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  link: {
    marginTop: 14,
    textAlign: 'center',
    color: colors.primary,
    fontWeight: '600',
  },
})
