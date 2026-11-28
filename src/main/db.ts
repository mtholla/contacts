import { Pool, type QueryResultRow } from 'pg'
import {
  formatEmail,
  formatPhone,
  formatZip,
  emailError,
  phoneError,
  zipError
} from '../shared/format'
import type { Contact, ContactInput } from '../shared/types'

function normalizeContactInput(input: ContactInput): ContactInput {
  const phone = formatPhone(input.phone)
  const zip = formatZip(input.zip)
  const email = formatEmail(input.email)

  const phoneIssue = phoneError(phone)
  if (phoneIssue) throw new Error(phoneIssue)
  const zipIssue = zipError(zip)
  if (zipIssue) throw new Error(zipIssue)
  const emailIssue = emailError(email)
  if (emailIssue) throw new Error(emailIssue)

  return {
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    streetAddress: input.streetAddress.trim(),
    city: input.city.trim(),
    state: input.state.trim(),
    zip,
    phone,
    email,
    comment: input.comment.trim()
  }
}

const connectionString =
  process.env.DATABASE_URL ?? 'postgresql://localhost:5432/contacts'

const pool = new Pool({ connectionString })

function mapRow(row: QueryResultRow): Contact {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    streetAddress: row.street_address,
    city: row.city,
    state: row.state,
    zip: row.zip,
    phone: row.phone,
    email: row.email ?? '',
    comment: row.comment,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString()
  }
}

export async function initDatabase(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS contacts (
      id SERIAL PRIMARY KEY,
      first_name TEXT NOT NULL DEFAULT '',
      last_name TEXT NOT NULL DEFAULT '',
      street_address TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      zip TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      comment TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
  await pool.query(
    `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT ''`
  )
}

export async function listContacts(search = ''): Promise<Contact[]> {
  const term = search.trim()

  if (!term) {
    const result = await pool.query(
      `SELECT * FROM contacts
       ORDER BY lower(last_name), lower(first_name), id`
    )
    return result.rows.map(mapRow)
  }

  const pattern = `%${term}%`
  const result = await pool.query(
    `SELECT * FROM contacts
     WHERE first_name ILIKE $1
        OR last_name ILIKE $1
        OR street_address ILIKE $1
        OR city ILIKE $1
        OR state ILIKE $1
        OR zip ILIKE $1
        OR phone ILIKE $1
        OR email ILIKE $1
        OR comment ILIKE $1
     ORDER BY lower(last_name), lower(first_name), id`,
    [pattern]
  )
  return result.rows.map(mapRow)
}

export async function getContact(id: number): Promise<Contact | null> {
  const result = await pool.query(`SELECT * FROM contacts WHERE id = $1`, [id])
  return result.rows[0] ? mapRow(result.rows[0]) : null
}

export async function createContact(input: ContactInput): Promise<Contact> {
  const normalized = normalizeContactInput(input)
  const result = await pool.query(
    `INSERT INTO contacts (
      first_name, last_name, street_address, city, state, zip, phone, email, comment
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *`,
    [
      normalized.firstName,
      normalized.lastName,
      normalized.streetAddress,
      normalized.city,
      normalized.state,
      normalized.zip,
      normalized.phone,
      normalized.email,
      normalized.comment
    ]
  )
  return mapRow(result.rows[0])
}

export async function updateContact(
  id: number,
  input: ContactInput
): Promise<Contact> {
  const normalized = normalizeContactInput(input)
  const result = await pool.query(
    `UPDATE contacts SET
      first_name = $1,
      last_name = $2,
      street_address = $3,
      city = $4,
      state = $5,
      zip = $6,
      phone = $7,
      email = $8,
      comment = $9,
      updated_at = NOW()
     WHERE id = $10
     RETURNING *`,
    [
      normalized.firstName,
      normalized.lastName,
      normalized.streetAddress,
      normalized.city,
      normalized.state,
      normalized.zip,
      normalized.phone,
      normalized.email,
      normalized.comment,
      id
    ]
  )

  if (!result.rows[0]) {
    throw new Error(`Contact ${id} not found`)
  }

  return mapRow(result.rows[0])
}

export async function deleteContact(id: number): Promise<void> {
  const result = await pool.query(`DELETE FROM contacts WHERE id = $1`, [id])
  if (result.rowCount === 0) {
    throw new Error(`Contact ${id} not found`)
  }
}

export async function closeDatabase(): Promise<void> {
  await pool.end()
}
