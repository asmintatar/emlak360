
const test = require('node:test')
const assert = require('node:assert/strict')

const API_URL = process.env.TEST_API_URL || 'http://localhost:5000'

// Test hesaplari
const USER_EMAIL = process.env.TEST_USER_EMAIL
const USER_PASSWORD = process.env.TEST_USER_PASSWORD
const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD

function checkCredentials(email, password, role) {
  assert.ok(
    email && password,
    `${role} test hesabi bilgileri eksik.`
  )
}

async function login(email, password) {
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  })

  assert.equal(response.status, 200, 'Giris basarili olmali')

  const cookie = response.headers.get('set-cookie')
  assert.ok(cookie, 'Oturum cerez bilgisi bulunamadi')

  return cookie.split(';')[0]
}

async function loginAsUser() {
  checkCredentials(USER_EMAIL, USER_PASSWORD, 'USER')
  return login(USER_EMAIL, USER_PASSWORD)
}

async function loginAsAdmin() {
  checkCredentials(ADMIN_EMAIL, ADMIN_PASSWORD, 'ADMIN')
  return login(ADMIN_EMAIL, ADMIN_PASSWORD)
}

async function request(path, cookie, method = 'GET') {
  return fetch(`${API_URL}${path}`, {
    method,
    headers: cookie ? { Cookie: cookie } : {},
  })
}

// ==========================================
// AUTH - YETKILENDIRME TESTLERI
// ==========================================

test('AUTH-01: Giris yapmayan kullanici 401 almali', async () => {
  const response = await request('/api/admin/users')
  assert.equal(response.status, 401)
})

test('AUTH-02: Normal kullanici 403 almali', async () => {
  const cookie = await loginAsUser()

  const response = await request('/api/admin/users', cookie)
  assert.equal(response.status, 403)
})

test('AUTH-03: Admin kullanici 200 almali', async () => {
  const cookie = await loginAsAdmin()

  const response = await request('/api/admin/users', cookie)
  assert.equal(response.status, 200)

  const data = await response.json()
  assert.ok(Array.isArray(data.users))
})

test('AUTH-04: Kullanici rolleri gecerli olmali', async () => {
  const cookie = await loginAsAdmin()

  const response = await request('/api/admin/users', cookie)
  assert.equal(response.status, 200)

  const data = await response.json()

  for (const user of data.users) {
    assert.ok(user.id)
    assert.ok(user.name)
    assert.ok(user.email)
    assert.ok(['ADMIN', 'USER'].includes(user.role))
  }
})

// ==========================================
// MOD - ILAN DENETIMI GUVENLIK TESTLERI
// ==========================================

test('MOD-01: Giris yapmayan kullanici ilanlari listeleyemez', async () => {
  const response = await request('/api/admin/listings')
  assert.equal(response.status, 401)
})

test('MOD-02: Normal kullanici ilanlari listeleyemez', async () => {
  const cookie = await loginAsUser()

  const response = await request(
    '/api/admin/listings?status=PENDING',
    cookie
  )

  assert.equal(response.status, 403)
})

test('MOD-03: Normal kullanici ilan onaylayamaz', async () => {
  const cookie = await loginAsUser()

  const response = await request(
    '/api/admin/listings/1/approve',
    cookie,
    'PATCH'
  )

  assert.equal(response.status, 403)
})

test('MOD-04: Normal kullanici ilan reddedemez', async () => {
  const cookie = await loginAsUser()

  const response = await request(
    '/api/admin/listings/1/reject',
    cookie,
    'PATCH'
  )

  assert.equal(response.status, 403)
})

// ==========================================
// MOD - VERI DOGRULAMA VE LISTELEME
// ==========================================

test('MOD-05: Admin bekleyen ilanlari listeleyebilir', async () => {
  const cookie = await loginAsAdmin()

  const response = await request(
    '/api/admin/listings?status=PENDING',
    cookie
  )

  assert.equal(response.status, 200)

  const data = await response.json()
  assert.ok(Array.isArray(data.listings))

  for (const listing of data.listings) {
    assert.equal(listing.status, 'PENDING')
    assert.ok(Number.isInteger(listing.id))
    assert.ok(listing.title)
  }
})

test('MOD-06: Gecersiz ilan durumu 400 donmeli', async () => {
  const cookie = await loginAsAdmin()

  const response = await request(
    '/api/admin/listings?status=INVALID',
    cookie
  )

  assert.equal(response.status, 400)
})

test('LIST-01: Oturumsuz ilan duzenleme 401', async () => {
  const response = await request('/api/listings/1', null, 'PATCH')
  assert.equal(response.status, 401)
})

test('LIST-02: Oturumsuz fotograf ekleme 401', async () => {
  const response = await request('/api/listings/1/images', null, 'POST')
  assert.equal(response.status, 401)
})

test('LIST-03: Gecersiz ilan ID ile duzenleme 400', async () => {
  const cookie = await loginAsUser()
  const response = await fetch(`${API_URL}/api/listings/abc`, {
    method: 'PATCH',
    headers: {
      Cookie: cookie,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ title: 'Yeni ilan basligi' })
  })
  assert.equal(response.status, 400)
})

test('LIST-04: Gecersiz ilan ID ile fotograf ekleme 400', async () => {
  const cookie = await loginAsUser()
  const response = await request('/api/listings/abc/images', cookie, 'POST')
  assert.equal(response.status, 400)
})

test('LIST-05: Bulunamayan ilana fotograf ekleme 404', async () => {
  const cookie = await loginAsUser()
  const response = await request('/api/listings/2147483647/images', cookie, 'POST')
  assert.equal(response.status, 404)
})
