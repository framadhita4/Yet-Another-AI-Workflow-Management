export type AuthUserDto = {
  uuid: string
  email: string
  username: string
  name: string
  created_at: string
}

export type AuthResponse = {
  token: string
  refresh_token: string
  is_new_user: boolean
  user: AuthUserDto
}
