import { PrismaClient } from '@prisma/client'
import { randomBytes, scrypt } from 'node:crypto'

const prisma = new PrismaClient()
const email = `bot-${Date.now()}@test.cydeon.dev`
const password = 'StripeBot123!'
const salt = randomBytes(16).toString('hex')

const derived = await new Promise((resolve, reject) => {
  scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve(key))
})

await prisma.user.create({
  data: {
    name: 'Stripe Test Bot',
    email,
    passwordHash: `${salt}:${derived.toString('hex')}`,
    emailVerified: true,
    role: 'customer',
  },
})

console.log(JSON.stringify({ email, password }))
await prisma.$disconnect()
