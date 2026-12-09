import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const order = await prisma.order.findFirst({
  where: { stripeCheckoutSessionId: 'cs_test_a065tF5GcoiJvvYnUikDkX8JNEwzqLoSkOaN64KTaEx5scPrEPLSPF2Q4d' },
  select: {
    id: true,
    status: true,
    number: true,
    quantity: true,
    amountUsd: true,
    currency: true,
    paidAt: true,
  },
})

console.log(JSON.stringify(order))
await prisma.$disconnect()
