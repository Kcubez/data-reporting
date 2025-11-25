import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function seedUser() {
  try {
    console.log('Creating user account...')
    
    // Hash password
    const hashedPassword = await bcrypt.hash('mot@123', 10)
    
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: 'mot@gmail.com' }
    })
    
    if (existingUser) {
      console.log('⚠️  User already exists!')
      console.log('Email:', existingUser.email)
      console.log('User ID:', existingUser.id)
      return
    }
    
    // Create user
    const user = await prisma.user.create({
      data: {
        email: 'mot@gmail.com',
        password: hashedPassword,
        name: 'Admin User'
      }
    })

    console.log('✅ User created successfully!')
    console.log('Email:', user.email)
    console.log('User ID:', user.id)
    console.log('\nYou can now login with:')
    console.log('Email: mot@gmail.com')
    console.log('Password: mot@123')
    
  } catch (error) {
    console.error('Unexpected error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

seedUser()
  .then(() => {
    console.log('\n✅ Seed completed!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Seed failed:', error)
    process.exit(1)
  })
