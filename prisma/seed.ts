import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

export async function seedDatabase(
  client: PrismaClient = prisma,
  environment: NodeJS.ProcessEnv = process.env
) {
  const isProductionSeed =
    environment.NODE_ENV === "production" ||
    environment.VERCEL_ENV === "production" ||
    Boolean(environment.SEED_ADMIN_EMAIL || environment.SEED_ADMIN_PASSWORD);
  const adminEmail =
    environment.SEED_ADMIN_EMAIL?.trim().toLowerCase() ||
    (isProductionSeed ? "" : "admin@topacaiteria.com.br");
  const adminPassword =
    environment.SEED_ADMIN_PASSWORD ||
    (isProductionSeed ? "" : "Admin@Top2026");

  if (
    isProductionSeed &&
    (!environment.SEED_ADMIN_EMAIL?.trim() ||
      !environment.SEED_ADMIN_PASSWORD ||
      environment.SEED_ADMIN_PASSWORD.length < 16)
  ) {
    throw new Error(
      "Defina SEED_ADMIN_EMAIL e uma SEED_ADMIN_PASSWORD com pelo menos 16 caracteres para criar o administrador em produção."
    );
  }

  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);

  // 1. Configurações da Loja
  await client.storeSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      storeName: "Top Açaíteria",
      logoUrl: "/images/logo-top.png",
      phone: "(24) 99999-1200",
      whatsapp: "5524999991200",
      instagram: "@topacaiteriaoficial",
      address: "Praça da Emancipação, 120C, Campo Alegre, Itatiaia - RJ",
      openingHours: "Terça-feira a domingo, das 15h30 às 22h",
      storeStatus: isProductionSeed ? "CLOSED" : "OPEN",
      defaultDeliveryFeeCents: 600,
      minOrderCents: 1500,
      pixKey: "contato@topacaiteria.com.br",
      pixKeyType: "EMAIL",
      paymentMethodsEnabled: {
        PIX: true,
        CASH: true,
        CARD_ON_DELIVERY: true,
      },
    },
  });

  // 2. Conta do administrador
  const admin = await client.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "Proprietário Top Açaíteria",
      email: adminEmail,
      phone: "(24) 99999-0001",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
    },
  });

  let customer: { id: string } | null = null;
  if (!isProductionSeed) {
    const staffPasswordHash = await bcrypt.hash("Equipe@Top2026", 10);
    const customerPasswordHash = await bcrypt.hash("Cliente@Top2026", 10);

    await client.user.upsert({
      where: { email: "atendente@topacaiteria.com.br" },
      update: {},
      create: {
        name: "Ana Silva",
        email: "atendente@topacaiteria.com.br",
        phone: "(24) 99999-0002",
        passwordHash: staffPasswordHash,
        role: "ATTENDANT",
        staffProfile: {
          create: {
            position: "Atendente",
            permissions: {
              viewOrders: true,
              acceptOrders: true,
              updateOrderStatus: true,
              viewCustomers: true,
            },
          },
        },
      },
    });

    await client.user.upsert({
      where: { email: "preparador@topacaiteria.com.br" },
      update: {},
      create: {
        name: "Lucas Ferreira",
        email: "preparador@topacaiteria.com.br",
        phone: "(24) 99999-0003",
        passwordHash: staffPasswordHash,
        role: "PREPARER",
        staffProfile: {
          create: {
            position: "Preparador",
            permissions: {
              viewAcceptedOrders: true,
              startPreparation: true,
              markReady: true,
            },
          },
        },
      },
    });

    await client.user.upsert({
      where: { email: "entregador@topacaiteria.com.br" },
      update: {},
      create: {
        name: "Rafael Costa",
        email: "entregador@topacaiteria.com.br",
        phone: "(24) 99999-0004",
        passwordHash: staffPasswordHash,
        role: "DELIVERER",
        staffProfile: {
          create: {
            position: "Entregador",
            permissions: {
              viewAssignedDeliveries: true,
              markOutForDelivery: true,
              confirmDelivery: true,
            },
          },
        },
      },
    });

    customer = await client.user.upsert({
      where: { email: "cliente@topacaiteria.com.br" },
      update: {},
      create: {
        name: "Mariana Oliveira",
        email: "cliente@topacaiteria.com.br",
        phone: "(24) 99988-7766",
        passwordHash: customerPasswordHash,
        role: "CUSTOMER",
        customerProfile: {
          create: {
            favoriteProductIds: [],
          },
        },
      },
    });
  }

  // 3. Zonas de entrega (Itatiaia - RJ)
  const zones = [
    { name: "Campo Alegre", neighborhood: "Campo Alegre", feeCents: 400, estimatedMinutes: 25 },
    { name: "Centro de Itatiaia", neighborhood: "Centro", feeCents: 600, estimatedMinutes: 35 },
    { name: "Vila Maia", neighborhood: "Vila Maia", feeCents: 700, estimatedMinutes: 40 },
    { name: "Jardim Itatiaia", neighborhood: "Jardim Itatiaia", feeCents: 800, estimatedMinutes: 45 },
    { name: "Penedo", neighborhood: "Penedo", feeCents: 1200, estimatedMinutes: 55 },
  ];

  const zoneRecords = [];
  for (const z of zones) {
    const rec = await client.deliveryZone.upsert({
      where: { neighborhood: z.neighborhood },
      update: {},
      create: z,
    });
    zoneRecords.push(rec);
  }

  if (customer) {
    const existingAddr = await client.address.findFirst({
      where: { userId: customer.id },
    });
    if (!existingAddr) {
      await client.address.create({
        data: {
          userId: customer.id,
          label: "Casa",
          street: "Rua das Palmeiras",
          number: "45",
          complement: "Casa B",
          neighborhood: "Campo Alegre",
          reference: "Próximo à Praça da Emancipação",
          city: "Itatiaia",
          state: "RJ",
          zipCode: "27580-000",
          deliveryZoneId: zoneRecords[0].id,
          isDefault: true,
        },
      });
    }
  }

  // 4. Categorias
  const categoriesData = [
    { name: "Açaí Tradicional", slug: "acai-tradicional", sortOrder: 1 },
    { name: "Açaí Especial", slug: "acai-especial", sortOrder: 2 },
    { name: "Copos Personalizados", slug: "copos-personalizados", sortOrder: 3 },
    { name: "Barcas", slug: "barcas", sortOrder: 4 },
    { name: "Combos", slug: "combos", sortOrder: 5 },
    { name: "Sorvetes", slug: "sorvetes", sortOrder: 6 },
    { name: "Milk-shakes", slug: "milk-shakes", sortOrder: 7 },
    { name: "Promoções", slug: "promocoes", sortOrder: 8 },
  ];

  const categoryMap = new Map<string, string>();
  for (const c of categoriesData) {
    const cat = await client.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    });
    categoryMap.set(c.slug, cat.id);
  }

  // 5. Produtos
  const productsData = [
    {
      categorySlug: "acai-tradicional",
      name: "Açaí Tradicional Clássico",
      slug: "acai-tradicional-classico",
      description: "Açaí puro batido na hora com banana fatiada, morango fresco, granola crocante e leite condensado.",
      priceCents: 1890,
      imageUrl: "/images/products/acai-tradicional.svg",
      ingredientsSummary: "Açaí tradicional, banana, morango, granola, leite condensado",
      availableSizes: ["300 ml", "400 ml", "500 ml", "700 ml"],
      isFeatured: true,
      isBestSeller: true,
    },
    {
      categorySlug: "acai-especial",
      name: "Açaí Especial Top Nutella",
      slug: "acai-especial-top-nutella",
      description: "Camadas generosas de açaí cremoso, Nutella original, leite em pó Ninho, morango e paçoca.",
      priceCents: 2490,
      promoPriceCents: 2290,
      imageUrl: "/images/products/acai-especial.svg",
      ingredientsSummary: "Açaí, Nutella, Leite em pó, Morango, Paçoca",
      availableSizes: ["400 ml", "500 ml", "700 ml"],
      isFeatured: true,
      isBestSeller: true,
      isPromo: true,
    },
    {
      categorySlug: "barcas",
      name: "Barca da Felicidade 1L",
      slug: "barca-da-felicidade-1l",
      description: "Barca completa com 1 litro de açaí, 4 frutas selecionadas, granola, Ninho, confetes, paçoca e Nutella.",
      priceCents: 5490,
      promoPriceCents: 4990,
      imageUrl: "/images/products/barca-felicidade.svg",
      ingredientsSummary: "1L Açaí, Morango, Banana, Kiwi, Uva, Nutella, Ninho, Granola",
      availableSizes: ["1 Litro"],
      isFeatured: true,
      isBestSeller: true,
      isPromo: true,
    },
    {
      categorySlug: "combos",
      name: "Combo Casal Top (2x 500ml)",
      slug: "combo-casal-top",
      description: "Dois copos de 500ml recheados com frutas frescas, granola, leite em pó e cobertura dupla.",
      priceCents: 4290,
      promoPriceCents: 3890,
      imageUrl: "/images/products/combo-casal.svg",
      ingredientsSummary: "2x Copo 500ml completos com frutas e coberturas",
      availableSizes: ["2x 500 ml"],
      isFeatured: true,
      isCombo: true,
      isPromo: true,
    },
    {
      categorySlug: "copos-personalizados",
      name: "Copo Fit Energia 400ml",
      slug: "copo-fit-energia-400ml",
      description: "Açaí zero açúcar com banana, morango, kiwi e granola artesanal sem conservantes.",
      priceCents: 2190,
      imageUrl: "/images/products/copo-personalizado.svg",
      ingredientsSummary: "Açaí zero açúcar, morango, banana, kiwi, granola",
      availableSizes: ["300 ml", "400 ml", "500 ml"],
      isFeatured: false,
      isBestSeller: false,
    },
    {
      categorySlug: "sorvetes",
      name: "Sorvete Tropical Ninho & Frutas",
      slug: "sorvete-tropical-ninho",
      description: "Creme gelado de leite Ninho com calda de morango artesanal e mix de frutas tropicais.",
      priceCents: 1990,
      imageUrl: "/images/products/sorvete-tropical.svg",
      ingredientsSummary: "Sorvete de Ninho, morango, manga, calda de morango",
      availableSizes: ["300 ml", "500 ml"],
      isFeatured: false,
      isBestSeller: true,
    },
    {
      categorySlug: "milk-shakes",
      name: "Milk-Shake Top de Açaí 500ml",
      slug: "milk-shake-top-acai",
      description: "Milk-shake ultra cremoso batido com açaí do Pará, leite condensado e borda de Nutella.",
      priceCents: 2390,
      imageUrl: "/images/products/milkshake-acai.svg",
      ingredientsSummary: "Açaí cremoso, sorvete, leite condensado, Nutella",
      availableSizes: ["400 ml", "500 ml"],
      isFeatured: true,
      isBestSeller: true,
    },
    {
      categorySlug: "promocoes",
      name: "Dupla da Tarde (2x 300ml)",
      slug: "dupla-da-tarde-300ml",
      description: "Dois copos de 300ml com banana, granola e leite condensado por preço promocional.",
      priceCents: 3380,
      promoPriceCents: 2790,
      imageUrl: "/images/products/promo-tarde.svg",
      ingredientsSummary: "2x Copo 300ml com banana, granola e leite condensado",
      availableSizes: ["2x 300 ml"],
      isCombo: true,
      isPromo: true,
    },
  ];

  for (const p of productsData) {
    const categoryId = categoryMap.get(p.categorySlug)!;
    const prod = await client.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        categoryId,
        name: p.name,
        slug: p.slug,
        description: p.description,
        priceCents: p.priceCents,
        promoPriceCents: p.promoPriceCents ?? null,
        imageUrl: p.imageUrl,
        ingredientsSummary: p.ingredientsSummary,
        availableSizes: p.availableSizes,
        availableAddons: ["Nutella Extra", "Morango Extra", "Paçoca"],
        isFeatured: p.isFeatured ?? false,
        isBestSeller: p.isBestSeller ?? false,
        isCombo: p.isCombo ?? false,
        isPromo: p.isPromo ?? false,
      },
    });

    await client.stockItem.upsert({
      where: { productId: prod.id },
      update: {},
      create: {
        productId: prod.id,
        name: `Produto: ${prod.name}`,
        unit: "un",
        currentQty: 80,
        minQty: 10,
        unitCostCents: Math.round(prod.priceCents * 0.4),
      },
    });
  }

  // 6. Tamanhos do Copo 3D
  const sizesData = [
    { name: "300 ml", volumeMl: 300, priceCents: 1490, maxFruits: 3, maxToppings: 4, maxSauces: 2, cupHeight: 1.55, cupRadiusTop: 0.64, cupRadiusBottom: 0.44, sortOrder: 1 },
    { name: "400 ml", volumeMl: 400, priceCents: 1790, maxFruits: 4, maxToppings: 5, maxSauces: 2, cupHeight: 1.72, cupRadiusTop: 0.70, cupRadiusBottom: 0.48, sortOrder: 2 },
    { name: "500 ml", volumeMl: 500, priceCents: 2090, maxFruits: 5, maxToppings: 6, maxSauces: 3, cupHeight: 1.92, cupRadiusTop: 0.76, cupRadiusBottom: 0.52, sortOrder: 3 },
    { name: "700 ml", volumeMl: 700, priceCents: 2690, maxFruits: 6, maxToppings: 7, maxSauces: 3, cupHeight: 2.16, cupRadiusTop: 0.84, cupRadiusBottom: 0.58, sortOrder: 4 },
    { name: "1 Litro", volumeMl: 1000, priceCents: 3490, maxFruits: 8, maxToppings: 8, maxSauces: 4, cupHeight: 2.38, cupRadiusTop: 0.94, cupRadiusBottom: 0.65, sortOrder: 5 },
  ];

  for (const s of sizesData) {
    await client.cupSize.upsert({
      where: { volumeMl: s.volumeMl },
      update: {},
      create: s,
    });
  }

  // 7. Ingredientes do Montador 3D
  const ingredientsData = [
    // Bases
    { name: "Açaí Tradicional", slug: "acai-tradicional", category: "BASE" as const, priceCents: 0, imageUrl: "/images/ingredients/base-acai-tradicional.svg", modelType: "acai-swirl", colorHex: "#3B0764", accentColorHex: "#6B21A8", textureType: "creamy", maxQuantity: 1, stockRequiredQty: 250, sortOrder: 1 },
    { name: "Açaí Zero Açúcar", slug: "acai-zero", category: "BASE" as const, priceCents: 250, imageUrl: "/images/ingredients/base-acai-zero.svg", modelType: "acai-swirl", colorHex: "#2E054E", accentColorHex: "#581C87", textureType: "creamy", maxQuantity: 1, stockRequiredQty: 250, sortOrder: 2 },
    { name: "Creme de Ninho", slug: "creme-ninho", category: "BASE" as const, priceCents: 200, imageUrl: "/images/ingredients/base-creme-ninho.svg", modelType: "acai-swirl", colorHex: "#FEF3C7", accentColorHex: "#FDE68A", textureType: "velvet", maxQuantity: 1, stockRequiredQty: 200, sortOrder: 3 },
    { name: "Creme de Cupuaçu", slug: "creme-cupuacu", category: "BASE" as const, priceCents: 200, imageUrl: "/images/ingredients/base-cupuacu.svg", modelType: "acai-swirl", colorHex: "#FDE68A", accentColorHex: "#F59E0B", textureType: "velvet", maxQuantity: 1, stockRequiredQty: 200, sortOrder: 4 },
    // Frutas (MVP + Expansão)
    { name: "Morango", slug: "morango", category: "FRUIT" as const, priceCents: 300, imageUrl: "/images/ingredients/morango.svg", modelType: "strawberry", colorHex: "#E11D48", accentColorHex: "#FDA4AF", textureType: "berry", maxQuantity: 3, stockRequiredQty: 45, sortOrder: 10 },
    { name: "Banana", slug: "banana", category: "FRUIT" as const, priceCents: 200, imageUrl: "/images/ingredients/banana.svg", modelType: "banana-slice", colorHex: "#FEF08A", accentColorHex: "#CA8A04", textureType: "slice", maxQuantity: 3, stockRequiredQty: 50, sortOrder: 11 },
    { name: "Kiwi", slug: "kiwi", category: "FRUIT" as const, priceCents: 350, imageUrl: "/images/ingredients/kiwi.svg", modelType: "kiwi-slice", colorHex: "#65A30D", accentColorHex: "#BEF264", textureType: "slice", maxQuantity: 3, stockRequiredQty: 40, sortOrder: 12 },
    { name: "Uva", slug: "uva", category: "FRUIT" as const, priceCents: 300, imageUrl: "/images/ingredients/uva.svg", modelType: "grape", colorHex: "#7E22CE", accentColorHex: "#D8B4FE", textureType: "glossy", maxQuantity: 3, stockRequiredQty: 45, sortOrder: 13 },
    { name: "Manga", slug: "manga", category: "FRUIT" as const, priceCents: 250, imageUrl: "/images/ingredients/manga.svg", modelType: "mango-cube", colorHex: "#F59E0B", accentColorHex: "#FDE68A", textureType: "cube", maxQuantity: 3, stockRequiredQty: 50, sortOrder: 14 },
    // Complementos
    { name: "Granola", slug: "granola", category: "TOPPING" as const, priceCents: 200, imageUrl: "/images/ingredients/granola.svg", modelType: "granola-clusters", colorHex: "#B45309", accentColorHex: "#F59E0B", textureType: "crunchy", maxQuantity: 3, stockRequiredQty: 30, sortOrder: 20 },
    { name: "Leite em Pó", slug: "leite-em-po", category: "TOPPING" as const, priceCents: 250, imageUrl: "/images/ingredients/leite-em-po.svg", modelType: "powder-dust", colorHex: "#FFFBEB", accentColorHex: "#FEF3C7", textureType: "powder", maxQuantity: 3, stockRequiredQty: 25, sortOrder: 21 },
    { name: "Leite Condensado", slug: "leite-condensado-comp", category: "TOPPING" as const, priceCents: 250, imageUrl: "/images/ingredients/leite-condensado-comp.svg", modelType: "condensed-swirl", colorHex: "#FEF9C3", accentColorHex: "#FDE047", textureType: "glossy", maxQuantity: 2, stockRequiredQty: 30, sortOrder: 22 },
    { name: "Paçoca", slug: "pacoca", category: "TOPPING" as const, priceCents: 250, imageUrl: "/images/ingredients/pacoca.svg", modelType: "crumbles", colorHex: "#D97706", accentColorHex: "#FCD34D", textureType: "crumb", maxQuantity: 3, stockRequiredQty: 25, sortOrder: 23 },
    { name: "Amendoim", slug: "amendoim", category: "TOPPING" as const, priceCents: 200, imageUrl: "/images/ingredients/amendoim.svg", modelType: "peanuts", colorHex: "#92400E", accentColorHex: "#D97706", textureType: "nut", maxQuantity: 3, stockRequiredQty: 25, sortOrder: 24 },
    { name: "Granulados", slug: "granulados", category: "TOPPING" as const, priceCents: 200, imageUrl: "/images/ingredients/granulados.svg", modelType: "sprinkles", colorHex: "#3E1F0D", accentColorHex: "#78350F", textureType: "sprinkle", maxQuantity: 3, stockRequiredQty: 20, sortOrder: 25 },
    { name: "Confetes", slug: "confetes", category: "TOPPING" as const, priceCents: 250, imageUrl: "/images/ingredients/confetes.svg", modelType: "confetti", colorHex: "#EC4899", accentColorHex: "#38BDF8", textureType: "candy", maxQuantity: 3, stockRequiredQty: 20, sortOrder: 26 },
    // Coberturas
    { name: "Nutella", slug: "nutella", category: "SAUCE" as const, priceCents: 450, imageUrl: "/images/ingredients/nutella.svg", modelType: "drizzle-thick", colorHex: "#3E1F0D", accentColorHex: "#6D3B1A", textureType: "hazelnut", maxQuantity: 2, stockRequiredQty: 35, sortOrder: 30 },
    { name: "Creme de Avelã", slug: "creme-de-avela", category: "SAUCE" as const, priceCents: 350, imageUrl: "/images/ingredients/creme-avela.svg", modelType: "drizzle-thick", colorHex: "#5C2D16", accentColorHex: "#92400E", textureType: "hazelnut", maxQuantity: 2, stockRequiredQty: 35, sortOrder: 31 },
    { name: "Chocolate", slug: "calda-chocolate", category: "SAUCE" as const, priceCents: 250, imageUrl: "/images/ingredients/chocolate.svg", modelType: "drizzle-lines", colorHex: "#291509", accentColorHex: "#5C2D16", textureType: "syrup", maxQuantity: 2, stockRequiredQty: 30, sortOrder: 32 },
    { name: "Calda Leite Condensado", slug: "calda-leite-condensado", category: "SAUCE" as const, priceCents: 250, imageUrl: "/images/ingredients/leite-condensado.svg", modelType: "drizzle-lines", colorHex: "#FEF08A", accentColorHex: "#FDE047", textureType: "syrup", maxQuantity: 2, stockRequiredQty: 30, sortOrder: 33 },
    { name: "Calda de Morango", slug: "calda-morango", category: "SAUCE" as const, priceCents: 250, imageUrl: "/images/ingredients/calda-morango.svg", modelType: "drizzle-spread", colorHex: "#DC2626", accentColorHex: "#FB7185", textureType: "syrup", maxQuantity: 2, stockRequiredQty: 30, sortOrder: 34 },
  ];

  for (const ing of ingredientsData) {
    const rec = await client.ingredient.upsert({
      where: { slug: ing.slug },
      update: {},
      create: {
        name: ing.name,
        slug: ing.slug,
        category: ing.category,
        priceCents: ing.priceCents,
        imageUrl: ing.imageUrl,
        modelType: ing.modelType,
        colorHex: ing.colorHex,
        accentColorHex: ing.accentColorHex,
        textureType: ing.textureType,
        maxQuantity: ing.maxQuantity,
        allowedCupSizes: [300, 400, 500, 700, 1000],
        stockRequiredQty: ing.stockRequiredQty,
        available: true,
        active: true,
        sortOrder: ing.sortOrder,
      },
    });

    await client.stockItem.upsert({
      where: { ingredientId: rec.id },
      update: {},
      create: {
        ingredientId: rec.id,
        name: rec.name,
        unit: "g",
        currentQty: 5000,
        minQty: 500,
        unitCostCents: Math.max(50, Math.round(rec.priceCents * 0.35)),
      },
    });
  }

  // 8. Cupons
  await client.coupon.upsert({
    where: { code: "TOP10" },
    update: {},
    create: {
      code: "TOP10",
      description: "10% de desconto na sua primeira montagem!",
      discountType: "PERCENT",
      discountValue: 10,
      minOrderCents: 2000,
      maxUses: 500,
      active: true,
    },
  });

  await client.coupon.upsert({
    where: { code: "BEMVINDO5" },
    update: {},
    create: {
      code: "BEMVINDO5",
      description: "R$ 5,00 de desconto em pedidos acima de R$ 25,00",
      discountType: "FIXED",
      discountValue: 500,
      minOrderCents: 2500,
      maxUses: 300,
      active: true,
    },
  });

  // 9. Avaliações de demonstração apenas em desenvolvimento e testes
  const reviewsCount = await client.review.count();
  if (!isProductionSeed && customer && reviewsCount === 0) {
    await client.review.createMany({
      data: [
        {
          userId: customer.id,
          authorName: "Mariana Oliveira",
          rating: 5,
          comment: "Montar meu copo em 3D e ainda desenhar um coração de Nutella foi incrível! Chegou igualzinho em Campo Alegre.",
          featured: true,
        },
        {
          authorName: "Pedro Henrique",
          rating: 5,
          comment: "O melhor açaí de Itatiaia! Cremoso na medida certa, frutas super frescas e entrega super rápida.",
          featured: true,
        },
        {
          authorName: "Camila Souza",
          rating: 5,
          comment: "Pedi a Barca da Felicidade pelo Pix e acompanhei cada etapa do pedido em tempo real. Nota 10!",
          featured: true,
        },
      ],
    });
  }

  // 10. Despesa exemplo para dashboard financeiro inicial
  const expensesCount = await client.expense.count();
  if (!isProductionSeed && expensesCount === 0) {
    await client.expense.create({
      data: {
        title: "Reposição Polpa de Açaí Premium 20kg",
        category: "Insumos",
        amountCents: 38000,
        notes: "Lote semanal fornecedor",
        actorId: admin.id,
      },
    });
  }

  console.log("Seed Top Açaíteria concluído com sucesso!");
}

if (require.main === module) {
  seedDatabase()
    .then(() => prisma.$disconnect())
    .catch(async (e) => {
      console.error(e);
      await prisma.$disconnect();
      process.exit(1);
    });
}
