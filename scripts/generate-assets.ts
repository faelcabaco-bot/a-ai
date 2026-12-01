import fs from "fs";
import path from "path";

const productsDir = path.join(process.cwd(), "public", "images", "products");
const ingredientsDir = path.join(process.cwd(), "public", "images", "ingredients");

fs.mkdirSync(productsDir, { recursive: true });
fs.mkdirSync(ingredientsDir, { recursive: true });

function productSvg(title: string, accent: string, emoji: string, sub: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#240B47"/>
      <stop offset="100%" stop-color="#4A148C"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#160829" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="400" height="300" rx="28" fill="url(#bg)"/>
  <circle cx="200" cy="135" r="120" fill="url(#glow)"/>
  <path d="M145 105 L255 105 L235 235 C233 246 222 252 200 252 C178 252 167 246 165 235 Z" fill="#FFFFFF" fill-opacity="0.18" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="3"/>
  <path d="M153 125 L247 125 L231 232 C228 240 218 245 200 245 C182 245 172 240 169 232 Z" fill="#3B0764"/>
  <ellipse cx="200" cy="118" rx="52" ry="18" fill="#581C87"/>
  <path d="M168 112 Q200 72 232 112" fill="#4C1D95"/>
  <circle cx="178" cy="106" r="11" fill="#EF4444"/>
  <circle cx="222" cy="106" r="11" fill="#FDE68A"/>
  <circle cx="200" cy="94" r="10" fill="${accent}"/>
  <text x="200" y="60" text-anchor="middle" font-size="34">${emoji}</text>
  <text x="200" y="276" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="18" fill="#FACC15">${title}</text>
  <text x="200" y="292" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#E9D5FF">${sub}</text>
</svg>`;
}

function ingredientSvg(label: string, color: string, accent: string, shape: "fruit" | "base" | "topping" | "sauce") {
  const centerShape =
    shape === "base"
      ? `<ellipse cx="100" cy="108" rx="56" ry="38" fill="${color}"/><path d="M58 96 Q100 45 142 96" fill="${accent}" opacity="0.5"/>`
      : shape === "fruit"
      ? `<circle cx="100" cy="96" r="42" fill="${color}"/><circle cx="88" cy="84" r="10" fill="${accent}" opacity="0.7"/><circle cx="114" cy="104" r="6" fill="${accent}"/>`
      : shape === "sauce"
      ? `<path d="M52 80 Q100 50 148 80 Q150 132 100 140 Q50 132 52 80 Z" fill="${color}"/><path d="M72 86 Q100 72 128 88" stroke="${accent}" stroke-width="6" fill="none" stroke-linecap="round"/>`
      : `<rect x="58" y="64" width="34" height="24" rx="10" fill="${color}"/><rect x="98" y="56" width="38" height="26" rx="10" fill="${accent}"/><rect x="74" y="96" width="48" height="28" rx="10" fill="${color}"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 180" width="200" height="180">
  <defs>
    <radialGradient id="ig" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="${color}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#1E0B36" stop-opacity="0.95"/>
    </radialGradient>
  </defs>
  <rect width="200" height="180" rx="24" fill="#1E0B36"/>
  <rect width="200" height="180" rx="24" fill="url(#ig)"/>
  ${centerShape}
  <text x="100" y="160" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="14" fill="#FFFFFF">${label}</text>
</svg>`;
}

const products: Array<[string, string, string, string, string]> = [
  ["acai-tradicional.svg", "Açaí Tradicional", "#FACC15", "🥣", "Banana, Morango & Granola"],
  ["acai-especial.svg", "Açaí Especial Top", "#F43F5E", "🍓", "Nutella, Morango & Ninho"],
  ["copo-personalizado.svg", "Copo Personalizado", "#A855F7", "✨", "Monte em 3D do seu jeito"],
  ["barca-felicidade.svg", "Barca da Felicidade", "#FACC15", "⛵", "1L completo para compartilhar"],
  ["combo-casal.svg", "Combo Casal Top", "#EC4899", "💜", "2 Copos 500ml + Coberturas"],
  ["sorvete-tropical.svg", "Sorvete Tropical", "#38BDF8", "🍨", "Creme gelado com frutas"],
  ["milkshake-acai.svg", "Milk-Shake de Açaí", "#C084FC", "🥤", "Batido cremoso com chantilly"],
  ["promo-tarde.svg", "Promoção da Tarde", "#F59E0B", "🔥", "Oferta especial por tempo limitado"],
];

for (const [file, title, accent, emoji, sub] of products) {
  fs.writeFileSync(path.join(productsDir, file), productSvg(title, accent, emoji, sub), "utf8");
}

const ingredients: Array<[string, string, string, string, "fruit" | "base" | "topping" | "sauce"]> = [
  ["base-acai-tradicional.svg", "Açaí Tradicional", "#4C1D95", "#7E22CE", "base"],
  ["base-acai-zero.svg", "Açaí Zero Açúcar", "#3B0764", "#6B21A8", "base"],
  ["base-creme-ninho.svg", "Creme de Ninho", "#FEF3C7", "#FDE68A", "base"],
  ["base-cupuacu.svg", "Creme de Cupuaçu", "#FDE68A", "#F59E0B", "base"],
  ["morango.svg", "Morango", "#EF4444", "#FCA5A5", "fruit"],
  ["banana.svg", "Banana", "#FDE047", "#FEF08A", "fruit"],
  ["kiwi.svg", "Kiwi", "#65A30D", "#BEF264", "fruit"],
  ["uva.svg", "Uva", "#7E22CE", "#D8B4FE", "fruit"],
  ["manga.svg", "Manga", "#F59E0B", "#FDE68A", "fruit"],
  ["granola.svg", "Granola", "#B45309", "#F59E0B", "topping"],
  ["leite-em-po.svg", "Leite em Pó", "#F8FAFC", "#FEF08A", "topping"],
  ["leite-condensado-comp.svg", "Leite Condensado", "#FEF9C3", "#FDE047", "topping"],
  ["pacoca.svg", "Paçoca", "#D97706", "#FBBF24", "topping"],
  ["amendoim.svg", "Amendoim", "#92400E", "#D97706", "topping"],
  ["granulados.svg", "Granulados", "#451A03", "#A16207", "topping"],
  ["confetes.svg", "Confetes", "#EC4899", "#38BDF8", "topping"],
  ["nutella.svg", "Nutella", "#3E1F0D", "#78350F", "sauce"],
  ["creme-avela.svg", "Creme de Avelã", "#5C2D16", "#92400E", "sauce"],
  ["chocolate.svg", "Calda Chocolate", "#291509", "#5C2D16", "sauce"],
  ["leite-condensado.svg", "Calda Condensado", "#FEF08A", "#FACC15", "sauce"],
  ["calda-morango.svg", "Calda Morango", "#DC2626", "#FB7185", "sauce"],
];

for (const [file, label, color, accent, shape] of ingredients) {
  fs.writeFileSync(path.join(ingredientsDir, file), ingredientSvg(label, color, accent, shape), "utf8");
}

console.log(`Gerados ${products.length} produtos e ${ingredients.length} ingredientes SVG.`);
