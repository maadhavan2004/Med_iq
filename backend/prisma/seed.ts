import prisma from '../src/utils/prisma.js';
import bcrypt from 'bcryptjs';

async function main() {
  const org = await prisma.organization.upsert({
    where: { slug: 'acme-medical' },
    update: {},
    create: { name: 'Acme Medical Devices', slug: 'acme-medical', industry: 'Medical Devices', country: 'US', currency: 'USD' },
  });

  const adminRole = await prisma.role.upsert({
    where: { id: 'role-admin' },
    update: {},
    create: { id: 'role-admin', name: 'Admin', description: 'Full system access', permissions: JSON.stringify({ admin: true, read: true, write: true, approve: true }) },
  });

  const execRole = await prisma.role.upsert({
    where: { id: 'role-executive' },
    update: {},
    create: { id: 'role-executive', name: 'Executive', description: 'Executive access', permissions: JSON.stringify({ read: true, approve: true, reports: true }) },
  });

  const financeRole = await prisma.role.upsert({
    where: { id: 'role-finance' },
    update: {},
    create: { id: 'role-finance', name: 'Finance Controller', description: 'Finance access', permissions: JSON.stringify({ read: true, approve: true, reports: true }) },
  });

  const pricingRole = await prisma.role.upsert({
    where: { id: 'role-pricing' },
    update: {},
    create: { id: 'role-pricing', name: 'Pricing Manager', description: 'Pricing management', permissions: JSON.stringify({ read: true, write: true, approve: true }) },
  });

  const salesRole = await prisma.role.upsert({
    where: { id: 'role-sales' },
    update: {},
    create: { id: 'role-sales', name: 'Sales User', description: 'Sales access', permissions: JSON.stringify({ read: true, write: true }) },
  });

  const passwordHash = await bcrypt.hash('password123', 10);
  const admin = await prisma.user.upsert({
    where: { id: 'user-admin' },
    update: {},
    create: { id: 'user-admin', email: 'admin@acme.com', passwordHash, firstName: 'System', lastName: 'Admin', roleId: adminRole.id, organizationId: org.id, active: true, status: 'active' },
  });

  const exec = await prisma.user.upsert({
    where: { id: 'user-exec' },
    update: {},
    create: { id: 'user-exec', email: 'exec@acme.com', passwordHash, firstName: 'Jane', lastName: 'Doe', roleId: execRole.id, organizationId: org.id, active: true, status: 'active' },
  });

  const finance = await prisma.user.upsert({
    where: { id: 'user-finance' },
    update: {},
    create: { id: 'user-finance', email: 'finance@acme.com', passwordHash, firstName: 'John', lastName: 'Smith', roleId: financeRole.id, organizationId: org.id, active: true, status: 'active' },
  });

  const pricing = await prisma.user.upsert({
    where: { id: 'user-pricing' },
    update: {},
    create: { id: 'user-pricing', email: 'pricing@acme.com', passwordHash, firstName: 'Alice', lastName: 'Johnson', roleId: pricingRole.id, organizationId: org.id, active: true, status: 'active' },
  });

  const sales = await prisma.user.upsert({
    where: { id: 'user-sales' },
    update: {},
    create: { id: 'user-sales', email: 'sales@acme.com', passwordHash, firstName: 'Bob', lastName: 'Wilson', roleId: salesRole.id, organizationId: org.id, active: true, status: 'active' },
  });

  const segment = await prisma.segment.upsert({
    where: { id: 'seg-1' },
    update: {},
    create: { id: 'seg-1', organizationId: org.id, name: 'Hospitals', description: 'Hospital customers' },
  });

  const segment2 = await prisma.segment.upsert({
    where: { id: 'seg-2' },
    update: {},
    create: { id: 'seg-2', organizationId: org.id, name: 'Clinics', description: 'Clinic customers' },
  });

  const customer = await prisma.customer.upsert({
    where: { id: 'cust-1' },
    update: {},
    create: { id: 'cust-1', organizationId: org.id, name: 'Metro General Hospital', segmentId: segment.id, region: 'North', country: 'US', tier: 'strategic' },
  });

  const customer2 = await prisma.customer.upsert({
    where: { id: 'cust-2' },
    update: {},
    create: { id: 'cust-2', organizationId: org.id, name: 'City Clinic', segmentId: segment2.id, region: 'South', country: 'US', tier: 'standard' },
  });

  const product = await prisma.product.upsert({
    where: { id: 'prod-1' },
    update: {},
    create: { id: 'prod-1', organizationId: org.id, name: 'CardioMonitor X200', sku: 'CM-X200', category: 'Monitoring', type: 'device', uom: 'each' },
  });

  const product2 = await prisma.product.upsert({
    where: { id: 'prod-2' },
    update: {},
    create: { id: 'prod-2', organizationId: org.id, name: 'Surgical Kit Pro', sku: 'SK-PRO', category: 'Surgical', type: 'consumable', uom: 'box' },
  });

  const priceList = await prisma.priceList.upsert({
    where: { id: 'pl-1' },
    update: {},
    create: { id: 'pl-1', organizationId: org.id, name: 'Standard Price List 2024', currency: 'USD', validFrom: new Date('2024-01-01'), validTo: new Date('2024-12-31'), status: 'active' },
  });

  await prisma.priceListItem.upsert({
    where: { id: 'pli-1' },
    update: {},
    create: { id: 'pli-1', priceListId: priceList.id, productId: product.id, unitPrice: 5000, currency: 'USD', minPrice: 4000, maxPrice: 6000 },
  });

  await prisma.priceListItem.upsert({
    where: { id: 'pli-2' },
    update: {},
    create: { id: 'pli-2', priceListId: priceList.id, productId: product2.id, unitPrice: 250, currency: 'USD', minPrice: 200, maxPrice: 300 },
  });

  await prisma.cost.upsert({
    where: { id: 'cost-1' },
    update: {},
    create: { id: 'cost-1', organizationId: org.id, productId: product.id, version: 1, costType: 'manufacturing', amount: 3200, currency: 'USD' },
  });

  await prisma.cost.upsert({
    where: { id: 'cost-2' },
    update: {},
    create: { id: 'cost-2', organizationId: org.id, productId: product2.id, version: 1, costType: 'manufacturing', amount: 140, currency: 'USD' },
  });

  const quote = await prisma.quote.upsert({
    where: { id: 'quote-1' },
    update: {},
    create: { id: 'quote-1', organizationId: org.id, quoteNumber: 'QT-1001', customerId: customer.id, totalAmount: 15000, currency: 'USD', discount: 5, status: 'pending', validUntil: new Date('2024-12-31') },
  });

  await prisma.quoteLine.upsert({
    where: { id: 'ql-1' },
    update: {},
    create: { id: 'ql-1', quoteId: quote.id, productId: product.id, quantity: 2, unitPrice: 7500, discount: 0, lineTotal: 15000 },
  });

  const quote2 = await prisma.quote.upsert({
    where: { id: 'quote-2' },
    update: {},
    create: { id: 'quote-2', organizationId: org.id, quoteNumber: 'QT-1002', customerId: customer2.id, totalAmount: 2500, currency: 'USD', discount: 10, status: 'accepted', validUntil: new Date('2024-12-31') },
  });

  await prisma.quoteLine.upsert({
    where: { id: 'ql-2' },
    update: {},
    create: { id: 'ql-2', quoteId: quote2.id, productId: product2.id, quantity: 10, unitPrice: 250, discount: 10, lineTotal: 2250 },
  });

  await prisma.budget.upsert({
    where: { id: 'budget-1' },
    update: {},
    create: { id: 'budget-1', organizationId: org.id, name: '2024 Revenue Budget', year: 2024, amount: 2000000, currency: 'USD' },
  });

  await prisma.device.upsert({
    where: { id: 'dev-1' },
    update: {},
    create: { id: 'dev-1', organizationId: org.id, productId: product.id, serialNumber: 'SN-001', model: 'X200', customerId: customer.id, status: 'active', installDate: new Date('2023-06-15'), warrantyExpiry: new Date('2026-06-15') },
  });

  await prisma.device.upsert({
    where: { id: 'dev-2' },
    update: {},
    create: { id: 'dev-2', organizationId: org.id, productId: product.id, serialNumber: 'SN-002', model: 'X200', customerId: customer2.id, status: 'active', installDate: new Date('2023-08-20'), warrantyExpiry: new Date('2026-08-20') },
  });

  await prisma.notification.upsert({
    where: { id: 'notif-1' },
    update: {},
    create: { id: 'notif-1', organizationId: org.id, userId: admin.id, title: 'Welcome to MedPrice IQ', message: 'Your account has been created. Use any demo account to log in.', type: 'system', severity: 'low' },
  });

  await prisma.configuration.upsert({
    where: { organizationId: org.id },
    update: {},
    create: {
      organizationId: org.id,
      workflowRules: JSON.stringify({ approvalThresholds: { low: 1000, medium: 5000, high: 20000 } }),
      thresholds: JSON.stringify({ minMargin: 5, discountMax: 25 }),
      aiSettings: JSON.stringify({ modelVersion: 'v1.0.0-mock', autoRun: false }),
      integrations: JSON.stringify({}),
      notifications: JSON.stringify({ email: true, inApp: true }),
    },
  });

  console.log('Seed data created successfully');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
