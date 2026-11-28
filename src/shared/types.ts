export interface Contact {
  id: number
  firstName: string
  lastName: string
  nickname: string
  streetAddress: string
  city: string
  state: string
  zip: string
  phone: string
  email: string
  comment: string
  createdAt: string
  updatedAt: string
}

export type ContactInput = Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>

export interface ContactsApi {
  list: (search?: string) => Promise<Contact[]>
  get: (id: number) => Promise<Contact | null>
  create: (contact: ContactInput) => Promise<Contact>
  update: (id: number, contact: ContactInput) => Promise<Contact>
  delete: (id: number) => Promise<void>
}
