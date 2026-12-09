import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

await prisma.order.deleteMany({
  where: { stripeCheckoutSessionId: 'cs_test_a065tF5GcoiJvvYnUikDkX8JNEwzqLoSkOaN64KTaEx5scPrEPLSPF2Q4d' },
})

await prisma.stripeEvent.deleteMany({
  where: { id: 'evt_1UkS8kJqZOlBpWptSQRbB2tP' },
})

await prisma.user.deleteMany({
  where: { email: { startsWith: 'bot-' } },
})

console.log('Temporary Stripe test data removed.')
await prisma.$disconnect()
