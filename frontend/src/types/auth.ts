export interface User {
  id: string
  email: string
  display_name: string
  created_at: string
}

export interface RegistrationInput {
  email: string
  display_name: string
  password: string
}

export interface LoginInput {
  email: string
  password: string
}

export interface TokenResponse {
  access_token: string
  token_type: 'bearer'
}
