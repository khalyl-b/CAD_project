import { api } from './client'
import type {
  LoginInput,
  RegistrationInput,
  TokenResponse,
  User,
} from '../types/auth'

export async function registerUser(payload: RegistrationInput): Promise<User> {
  const response = await api.post<User>('/auth/register', payload)
  return response.data
}

export async function loginUser(payload: LoginInput): Promise<TokenResponse> {
  const response = await api.post<TokenResponse>('/auth/login', payload)
  return response.data
}

export async function getCurrentUser(): Promise<User> {
  const response = await api.get<User>('/auth/me')
  return response.data
}
