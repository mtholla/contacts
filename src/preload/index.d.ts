import type { ContactsApi } from '../shared/types'

declare global {
  interface Window {
    contacts: ContactsApi
  }
}

export {}
