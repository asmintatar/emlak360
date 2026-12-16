'use strict'
const { Router } = require('express')

function createConversationRepliesRouter(prisma, requireAuth) {
  const router = Router()
  router.use(requireAuth)

  async function permittedRequest(req, res) {
    const id = Number(req.params.requestId)
    if (!Number.isSafeInteger(id) || id < 1) {
      res.status(400).json({ message: 'Geçersiz görüşme numarası.' })
      return null
    }
    const contact = await prisma.contactRequest.findUnique({
      where: { id },
      select: { id: true, senderId: true, listing: { select: { userId: true } } },
    })
    if (!contact) {
      res.status(404).json({ message: 'Görüşme bulunamadı.' })
      return null
    }
    const accountId = Number(req.user.id)
    if (accountId !== contact.senderId && accountId !== contact.listing.userId) {
      res.status(403).json({ message: 'Bu görüşmeye erişim yetkiniz yok.' })
      return null
    }
    return contact
  }

  router.get('/:requestId/replies', async (req, res) => {
    try {
      const contact = await permittedRequest(req, res)
      if (!contact) return
      const replies = await prisma.$queryRaw`
        SELECT r."id", r."authorId", u."name" AS "authorName",
               r."body", r."createdAt"
        FROM "ContactReply" r
        JOIN "User" u ON u."id" = r."authorId"
        WHERE r."contactRequestId" = ${contact.id}
        ORDER BY r."createdAt" ASC, r."id" ASC
      `
      res.json({ replies })
    } catch (error) {
      console.error('GET conversation replies:', error.message)
      res.status(500).json({ message: 'Mesajlar yüklenemedi.' })
    }
  })

  router.post('/:requestId/replies', async (req, res) => {
    try {
      const contact = await permittedRequest(req, res)
      if (!contact) return
      const body = typeof req.body?.message === 'string' ? req.body.message.trim() : ''
      if (body.length < 1 || body.length > 1000) {
        return res.status(400).json({ message: 'Mesaj 1–1000 karakter olmalıdır.' })
      }
      const authorId = Number(req.user.id)
      const rows = await prisma.$queryRaw`
        WITH inserted AS (
          INSERT INTO "ContactReply" ("contactRequestId", "authorId", "body")
          VALUES (${contact.id}, ${authorId}, ${body})
          RETURNING "id", "authorId", "body", "createdAt"
        )
        SELECT i."id", i."authorId", u."name" AS "authorName", i."body", i."createdAt"
        FROM inserted i JOIN "User" u ON u."id" = i."authorId"
      `
      res.status(201).json({ reply: rows[0] })
    } catch (error) {
      console.error('POST conversation reply:', error.message)
      res.status(500).json({ message: 'Mesaj gönderilemedi.' })
    }
  })
  return router
}
module.exports = { createConversationRepliesRouter }
