import { PrismaClient } from '../src/generated/prisma/client.js'
import { PrismaPg } from '@prisma/adapter-pg'
import { env } from '../src/config/env.js'
import { hashPassword } from '../src/utils/password.js'

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) })

const main = async () => {
  const password = await hashPassword('samicho2371')
  const adminRole = await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: { description: 'Full boutique administration access', isSystem: true },
    create: { name: 'ADMIN', description: 'Full boutique administration access', isSystem: true },
  })
  const admin = await prisma.user.upsert({
    where: { email: 'samuel@email.com' },
    update: { password, firstName: 'sami', lastName: 'samicho', status: 'ACTIVE', emailVerified: true },
    create: { email: 'samuel@email.com', password, firstName: 'sami', lastName: 'samicho', status: 'ACTIVE', emailVerified: true },
  })
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: admin.id, roleId: adminRole.id } },
    update: {},
    create: { userId: admin.id, roleId: adminRole.id },
  })
  await prisma.category.createMany({
    data: [
      { name: 'Shoes', slug: 'shoes' },
      { name: 'Clothing', slug: 'clothing' },
      { name: 'Accessories', slug: 'accessories' },
    ],
    skipDuplicates: true,
  })

  const categories = Object.fromEntries((await prisma.category.findMany()).map((category) => [category.name, category.id]))

  const catalogue = [
    { name: 'Nike Dunk Low Retro', type: 'SHOES', category: 'Shoes', image: '/images/products/nike-dunk-low.jpg', description: 'The low-cut basketball classic in a white and black colourway, with a padded collar and a cupsole that grips the court and the pavement alike.', price: 110, sizes: ['40', '41', '42', '43', '44', '45'] },
    { name: 'Nike Air Max 90', type: 'SHOES', category: 'Shoes', image: '/images/products/nike-air-max-90.jpg', description: 'A retro runner silhouette with layered mesh and suede, a visible Air unit in the heel and a waffle outsole for all-day cushioning.', price: 130, sizes: ['40', '41', '42', '43', '44', '45'] },
    { name: 'Adidas Samba OG', type: 'SHOES', category: 'Shoes', image: '/images/products/adidas-samba-og.jpg', description: 'The indoor football icon in white leather with black stripes, a gum rubber sole and a soft suede toe cap. Slim, low and endlessly wearable.', price: 95, sizes: ['40', '41', '42', '43', '44', '45'] },
    { name: 'Adidas Gazelle', type: 'SHOES', category: 'Shoes', image: '/images/products/adidas-gazelle.jpg', description: 'A slim retro trainer in deep navy suede with white stripes and a gum sole — the cleanest way to finish a pair of jeans.', price: 90, sizes: ['40', '41', '42', '43', '44', '45'] },
    { name: 'Air Jordan 1 Mid', type: 'SHOES', category: 'Shoes', image: '/images/products/air-jordan-1-mid.jpg', description: 'The mid-top original in white leather with red and black overlays, a padded collar and Nike Air cushioning underfoot.', price: 135, sizes: ['40', '41', '42', '43', '44', '45'] },
    { name: 'New Balance 550', type: 'SHOES', category: 'Shoes', image: '/images/products/new-balance-550.jpg', description: 'A low-top leather basketball shoe from the 1980s, revived in white and grey with a perforated toe panel and a cream sole.', price: 120, sizes: ['40', '41', '42', '43', '44', '45'] },
    { name: 'Vans Old Skool', type: 'SHOES', category: 'Shoes', image: '/images/products/vans-old-skool.jpg', description: 'The classic skate shoe in black canvas and suede with the signature white side stripe and a waffle-grip rubber sole.', price: 70, sizes: ['40', '41', '42', '43', '44', '45'] },
    { name: 'Converse Chuck Taylor High Top', type: 'SHOES', category: 'Shoes', image: '/images/products/converse-chuck-taylor.jpg', description: 'The canvas high-top that never went out of style — black upper, white rubber toe cap and a vulcanised sole.', price: 65, sizes: ['40', '41', '42', '43', '44', '45'] },
    { name: 'Puma Suede Classic', type: 'SHOES', category: 'Shoes', image: '/images/products/puma-suede-classic.jpg', description: 'A 1970s basketball silhouette in black suede with a white side stripe and a clean white sole. Simple, soft and built to last.', price: 75, sizes: ['40', '41', '42', '43', '44', '45'] },
    { name: 'Timberland 6-Inch Premium Boot', type: 'SHOES', category: 'Shoes', image: '/images/products/timberland-6-inch-boot.jpg', description: 'The wheat nubuck work boot with a padded leather collar, sealed seams and a lugged rubber outsole that handles winter properly.', price: 190, sizes: ['40', '41', '42', '43', '44', '45'] },
    { name: 'Plaid Flannel Shirt', type: 'CLOTHING', category: 'Clothing', image: '/images/products/plaid-flannel-shirt.jpg', description: 'Brushed cotton flannel in a rich tartan, cut with a relaxed shoulder and a rounded hem.', price: 79, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Mauve Crew-Neck Tee', type: 'CLOTHING', category: 'Clothing', image: '/images/products/mauve-crew-tee.jpg', description: 'Heavyweight combed cotton with a soft hand-feel and a collar that keeps its shape wash after wash.', price: 34, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Green Overshirt', type: 'CLOTHING', category: 'Clothing', image: '/images/products/green-overshirt.jpg', description: 'A gauzy layer for changing seasons — roomy through the body with a clean camp collar.', price: 89, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Slim Straight Jeans', type: 'CLOTHING', category: 'Clothing', image: '/images/products/slim-straight-jeans.jpg', description: 'Rigid indigo denim with a slim-straight leg and a mid rise that sits comfortably all day.', price: 98, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Denim Shorts', type: 'CLOTHING', category: 'Clothing', image: '/images/products/denim-shorts.jpg', description: 'Cut from the same rigid denim as our jeans and finished with a clean, raw hem.', price: 54, sizes: ['28', '30', '32', '34'] },
    { name: 'Sand Linen Shorts', type: 'CLOTHING', category: 'Clothing', image: '/images/products/sand-linen-shorts.jpg', description: 'Airy washed linen in a warm sand tone with a drawstring waist and a rolled hem. Made for still afternoons.', price: 58, sizes: ['28', '30', '32', '34'] },
    { name: 'Mint Linen Shorts', type: 'CLOTHING', category: 'Clothing', image: '/images/products/mint-linen-shorts.jpg', description: 'A soft mint green linen short with an elasticated drawstring waist — pale, cool and barely there.', price: 55, sizes: ['28', '30', '32', '34'] },
    { name: 'Off-White Linen Shorts', type: 'CLOTHING', category: 'Clothing', image: '/images/products/off-white-linen-shorts.jpg', description: 'Crisp off-white linen with a flat front, side pockets and a clean hem. The one pair that goes with everything.', price: 60, sizes: ['28', '30', '32', '34'] },
    { name: 'Light Wash Denim Jorts', type: 'CLOTHING', category: 'Clothing', image: '/images/products/light-wash-denim-jorts.jpg', description: 'Long-line jorts in a light blue wash with a raw frayed hem, cut loose through the thigh.', price: 65, sizes: ['28', '30', '32', '34'] },
    { name: 'Black Denim Shorts', type: 'CLOTHING', category: 'Clothing', image: '/images/products/black-denim-shorts.jpg', description: 'Black rigid denim cut just above the knee, with tonal stitching and a clean folded hem.', price: 68, sizes: ['28', '30', '32', '34'] },
    { name: 'Navy Cargo Shorts', type: 'CLOTHING', category: 'Clothing', image: '/images/products/navy-cargo-shorts.jpg', description: 'Deep navy cotton cargo shorts with two bellowed side pockets and a drawcord waist. Utility, quietly done.', price: 72, sizes: ['28', '30', '32', '34'] },
    { name: 'Tan Cargo Shorts', type: 'CLOTHING', category: 'Clothing', image: '/images/products/tan-cargo-shorts.jpg', description: 'Tan cotton twill cargo shorts with flap pockets and a woven belt — the desert-issue classic in a shorter cut.', price: 74, sizes: ['28', '30', '32', '34'] },
    { name: 'Stone Chino Shorts', type: 'CLOTHING', category: 'Clothing', image: '/images/products/stone-chino-shorts.jpg', description: 'Stone-beige cotton twill chino shorts with a flat front and a turn-up hem, smart enough for lunch.', price: 62, sizes: ['28', '30', '32', '34'] },
    { name: 'Pastel Blue Chino Shorts', type: 'CLOTHING', category: 'Clothing', image: '/images/products/pastel-blue-chino-shorts.jpg', description: 'A pale powder-blue chino short in soft washed cotton, cut slim through the leg with a clean waistband.', price: 62, sizes: ['28', '30', '32', '34'] },
    { name: 'Coral Chino Shorts', type: 'CLOTHING', category: 'Clothing', image: '/images/products/coral-chino-shorts.jpg', description: 'Warm terracotta-coral cotton shorts with a flat front waistband — the brightest thing in a summer wardrobe.', price: 64, sizes: ['28', '30', '32', '34'] },
    { name: 'Charcoal Chino Shorts', type: 'CLOTHING', category: 'Clothing', image: '/images/products/charcoal-chino-shorts.jpg', description: 'Charcoal grey chino shorts in brushed cotton twill with a rolled hem. The grown-up neutral.', price: 66, sizes: ['28', '30', '32', '34'] },
    { name: 'Teal Piqué Polo', type: 'CLOTHING', category: 'Clothing', image: '/images/products/teal-polo.jpg', description: 'Breathable cotton piqué with a two-button placket — smart enough for the week, easy on the weekend.', price: 45, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'White Poplin Dress Shirt', type: 'CLOTHING', category: 'Clothing', image: '/images/products/white-poplin-dress-shirt.jpg', description: 'Crisp cotton poplin with a cutaway collar and French cuffs — the shirt that makes tailoring effortless.', price: 95, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Cream Oxford Shirt', type: 'CLOTHING', category: 'Clothing', image: '/images/products/cream-oxford-shirt.jpg', description: 'Washed cream oxford cotton with a soft button-down collar and a single chest pocket. Easy with denim or chinos.', price: 75, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Light Blue Oxford Button-Down Shirt', type: 'CLOTHING', category: 'Clothing', image: '/images/products/light-blue-oxford-button-down.jpg', description: 'Our everyday button-down in a pale blue oxford weave, soft from the first wear and sharp enough for the office.', price: 79, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Blue Gingham Shirt', type: 'CLOTHING', category: 'Clothing', image: '/images/products/blue-gingham-shirt.jpg', description: 'A neat blue and white gingham check in breathable cotton, cut relaxed with a slightly shorter hem.', price: 68, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Floral Print Shirt', type: 'CLOTHING', category: 'Clothing', image: '/images/products/floral-print-shirt.jpg', description: 'A muted tropical floral print on a short-sleeve camp shirt — the vacation piece that works in the city.', price: 82, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Olive Linen Shirt', type: 'CLOTHING', category: 'Clothing', image: '/images/products/olive-linen-shirt.jpg', description: 'Pure washed linen in a deep olive, cut roomy with a camp collar so it creases the right way.', price: 85, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'White Mandarin Collar Shirt', type: 'CLOTHING', category: 'Clothing', image: '/images/products/mandarin-collar-shirt.jpg', description: 'Clean band collar with a hidden placket in white cotton — minimal, modern, and easy to dress up.', price: 88, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Sand Shacket', type: 'CLOTHING', category: 'Clothing', image: '/images/products/sand-shacket.jpg', description: 'A shirt-jacket in sand cotton twill with two large chest pockets and a boxy body. Layer it over a tee.', price: 110, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Navy Chambray Shirt', type: 'CLOTHING', category: 'Clothing', image: '/images/products/navy-chambray-shirt.jpg', description: 'Lightweight navy chambray with a soft washed hand and a gentle fade at the seams. Denim’s softer cousin.', price: 78, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Orange Graphic Tee', type: 'CLOTHING', category: 'Clothing', image: '/images/products/orange-graphic-tee.jpg', description: 'A wash-soft cotton tee with a small chest print and a boxy, slightly cropped body.', price: 32, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Colourblock Raglan Tee', type: 'CLOTHING', category: 'Clothing', image: '/images/products/colourblock-raglan-tee.jpg', description: 'Contrast raglan sleeves in a slub cotton jersey, finished with a ribbed neckline.', price: 36, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Dream Graphic Tee', type: 'CLOTHING', category: 'Clothing', image: '/images/products/dream-graphic-tee.jpg', description: 'Our olive staple with a faded screen print, garment-dyed so every piece fades a little differently.', price: 34, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'White Graphic Tee', type: 'CLOTHING', category: 'Clothing', image: '/images/products/white-graphic-tee.jpg', description: 'A bright white cotton tee with a soft-hand watercolour print across the chest.', price: 30, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Tailored Black Trousers', type: 'CLOTHING', category: 'Clothing', image: '/images/products/tailored-trousers.jpg', description: 'A pressed straight-leg trouser in a fluid wool blend, with a hidden hook closure at the waist.', price: 89, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Pleated Wool Trousers', type: 'CLOTHING', category: 'Clothing', image: '/images/products/pleated-wool-trousers.jpg', description: 'Charcoal wool trousers with a single front pleat, a sharp pressed crease and a straight leg that drapes cleanly from the hip.', price: 110, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Stone Chino Trousers', type: 'CLOTHING', category: 'Clothing', image: '/images/products/stone-chino-trousers.jpg', description: 'Mid-weight cotton twill chinos in a warm stone shade, with a clean straight leg and a comfortable mid rise.', price: 72, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Slim Fit Chino', type: 'CLOTHING', category: 'Clothing', image: '/images/products/slim-fit-chino.jpg', description: 'Navy cotton chinos cut slim through the thigh and tapered to the ankle — the sharpest way to wear chinos without a suit.', price: 78, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Brown Corduroy Trousers', type: 'CLOTHING', category: 'Clothing', image: '/images/products/brown-corduroy-trousers.jpg', description: 'Fine-wale cotton corduroy in a deep tobacco brown, cut straight with a soft brushed hand-feel.', price: 85, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Grey Jersey Sweatpants', type: 'CLOTHING', category: 'Clothing', image: '/images/products/grey-jersey-sweatpants.jpg', description: 'Heavy heather-grey loopback jersey with an elastic drawstring waist and ribbed cuffs — the pair you live in on rest days.', price: 58, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Baggy Wide-Leg Jeans', type: 'CLOTHING', category: 'Clothing', image: '/images/products/baggy-wide-leg-jeans.jpg', description: 'Rigid mid-blue denim with a relaxed, roomy leg and a wide hem that breaks over the shoe. Nothing skinny about it.', price: 95, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Skinny Fit Black Jeans', type: 'CLOTHING', category: 'Clothing', image: '/images/products/skinny-black-jeans.jpg', description: 'Stretch black denim that sits close all the way down and a clean tonal stitch. Our narrowest cut.', price: 88, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Washed Black Jeans', type: 'CLOTHING', category: 'Clothing', image: '/images/products/washed-black-jeans.jpg', description: 'Black denim garment-washed to a soft charcoal with subtle whiskering at the hip, cut straight with a mid rise.', price: 92, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Dark Indigo Straight Jeans', type: 'CLOTHING', category: 'Clothing', image: '/images/products/dark-indigo-straight-jeans.jpg', description: 'A deep indigo wash on rigid denim, cut straight through the leg and finished with a clean, unfaded hem.', price: 98, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Ice Wash Light Blue Jeans', type: 'CLOTHING', category: 'Clothing', image: '/images/products/ice-wash-light-blue-jeans.jpg', description: 'Pale frosted blue denim with a soft ice wash that lightens from the thigh down. The breeziest pair we make.', price: 90, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Carpenter Jeans', type: 'CLOTHING', category: 'Clothing', image: '/images/products/carpenter-jeans.jpg', description: 'Utility denim with a hammer loop, ruler pocket and a relaxed straight leg — workwear details, everyday fit.', price: 105, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Patchwork Jeans', type: 'CLOTHING', category: 'Clothing', image: '/images/products/patchwork-jeans.jpg', description: 'Panels of contrasting blue denim stitched together with heavy contrast topstitching, so no two pairs fade alike.', price: 120, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Selvedge Raw Denim Jeans', type: 'CLOTHING', category: 'Clothing', image: '/images/products/selvedge-raw-denim-jeans.jpg', description: 'Stiff 14oz raw selvedge denim with a clean red edge at the hem. Unwashed and meant to fade with you.', price: 140, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Acid Wash Jeans', type: 'CLOTHING', category: 'Clothing', image: '/images/products/acid-wash-jeans.jpg', description: 'A mottled acid wash in light and mid blue with a soft hand-feel, straight leg and a slightly cropped hem.', price: 88, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Ripped Distressed Jeans', type: 'CLOTHING', category: 'Clothing', image: '/images/products/ripped-distressed-jeans.jpg', description: 'Light blue denim with hand-finished rips at both knees and frayed threads left raw on purpose.', price: 95, sizes: ['28', '30', '32', '34', '36'] },
    { name: 'Black Boxy Tee', type: 'CLOTHING', category: 'Clothing', image: '/images/products/black-boxy-tee.jpg', description: 'The plain black tee, done properly: dense cotton, dropped shoulder, clean twin-needle hem.', price: 32, sizes: ['S', 'M', 'L', 'XL'] },
    { name: 'Long-Sleeve Cotton Tee', type: 'CLOTHING', category: 'Clothing', image: '/images/products/long-sleeve-tee.jpg', description: 'A midweight long-sleeve tee in warm sand, cut straight through the body with ribbed cuffs.', price: 42, sizes: ['S', 'M', 'L', 'XL'] },
  ] as const

  for (const entry of catalogue) {
    const existing = await prisma.product.findFirst({ where: { name: entry.name } })
    const product = existing
      ? await prisma.product.update({ where: { id: existing.id }, data: { imageUrl: entry.image, description: entry.description } })
      : await prisma.product.create({
          data: {
            name: entry.name,
            description: entry.description,
            type: entry.type,
            categoryId: categories[entry.category],
            imageUrl: entry.image,
          },
        })

    for (const size of entry.sizes) {
      const sku = `${entry.name.slice(0, 3).toUpperCase().replace(/\s/g, '')}-${size}-${product.id.slice(-5).toUpperCase()}`
      await prisma.productVariant.upsert({
        where: { sku },
        update: { sellingPrice: entry.price, costPrice: Number((entry.price * 0.45).toFixed(2)), quantity: 12 },
        create: {
          productId: product.id,
          sku,
          size,
          sellingPrice: entry.price,
          costPrice: Number((entry.price * 0.45).toFixed(2)),
          quantity: 12,
          minimumStock: 3,
        },
      })
    }
  }
}

main().finally(() => prisma.$disconnect())
