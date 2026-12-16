// Menü verisini çeker ve besin hesaplarını yapar.

const DIET_LEVELS = { et: 0, vejetaryen: 1, vegan: 2 };

async function fetchMenuData() {
  const response = await fetch("data.json");
  if (!response.ok) {
    throw new Error(`Sunucu ${response.status} yanıtı verdi`);
  }
  return response.json();
}

// Yükleniyor ve hata durumlarını gösterir; hata olursa tekrar deneme düğmesi ekler.
async function loadMenuData(statusElement, onReady) {
  statusElement.className = "status status--loading";
  statusElement.textContent = "Menü yükleniyor…";

  let data;
  try {
    data = await fetchMenuData();
  } catch (error) {
    console.error("Menü verisi alınamadı:", error);
    const message =
      window.location.protocol === "file:"
        ? "Menü yüklenemedi. Sayfa dosyadan açıldığı için tarayıcı data.json dosyasını okuyamıyor. Siteyi VS Code Live Server ile aç."
        : "Menü yüklenemedi. Bağlantını kontrol edip tekrar dene.";
    const retryButton = createElement("button", {
      className: "button button--small",
      text: "Tekrar dene",
      attributes: { type: "button" },
    });
    retryButton.addEventListener("click", () => loadMenuData(statusElement, onReady));
    statusElement.className = "status status--error";
    statusElement.replaceChildren(createElement("p", { text: message }), retryButton);
    return;
  }

  statusElement.className = "status";
  statusElement.textContent = "";
  onReady(data);
}

// data.json değerleri 100 gram içindir.
function calculateKcal(ingredient, grams) {
  return Math.round((ingredient.kcal * grams) / 100);
}

// items: [{ ingredient: "malzeme-kimligi", grams: 100 }]
function calculateTotals(items, ingredients) {
  const totals = { kcal: 0, protein: 0, carb: 0, fat: 0 };
  items.forEach((item) => {
    const ingredient = ingredients[item.ingredient];
    totals.kcal += calculateKcal(ingredient, item.grams);
    totals.protein += (ingredient.protein * item.grams) / 100;
    totals.carb += (ingredient.carb * item.grams) / 100;
    totals.fat += (ingredient.fat * item.grams) / 100;
  });
  return totals;
}

// Protein ve karbonhidrat gramı 4, yağ gramı 9 kcal enerji verir.
function calculateEnergyShares(totals) {
  const energy = { protein: totals.protein * 4, carb: totals.carb * 4, fat: totals.fat * 9 };
  const total = energy.protein + energy.carb + energy.fat;
  const toPercent = (value) => (total === 0 ? 0 : Math.round((value / total) * 100));
  return {
    protein: toPercent(energy.protein),
    carb: toPercent(energy.carb),
    fat: toPercent(energy.fat),
  };
}

function findAllergens(items, ingredients) {
  return new Set(items.flatMap((item) => ingredients[item.ingredient].allergens));
}

function getAllergenNames(allergenIds, data) {
  return data.allergens
    .filter((allergen) => allergenIds.has(allergen.id))
    .map((allergen) => allergen.name.toLocaleLowerCase("tr"));
}

// Bir yemek, en az kısıtlı malzemesi kadar vegan veya vejetaryendir.
function isSuitableForDiet(items, ingredients, diet) {
  if (!diet) return true;
  return items.every((item) => DIET_LEVELS[ingredients[item.ingredient].diet] >= DIET_LEVELS[diet]);
}

// "Köfte" ile "kofte" aramasını eşleştirmek için Türkçe harfleri sadeleştirir.
function normalizeText(text) {
  return text
    .toLocaleLowerCase("tr")
    .replaceAll("ı", "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function readAvoidedAllergens(data) {
  const saved = readStorage(STORAGE_KEYS.allergens, []);
  const knownIds = data.allergens.map((allergen) => allergen.id);
  return new Set(Array.isArray(saved) ? saved.filter((id) => knownIds.includes(id)) : []);
}

// Alerjen kutucuklarını oluşturur; seçim tüm sayfalarda ortaktır.
function renderAllergenOptions(container, data, avoidedAllergens, onChange) {
  const chips = data.allergens.map((allergen) => {
    const checkbox = createElement("input", { attributes: { type: "checkbox", value: allergen.id } });
    checkbox.checked = avoidedAllergens.has(allergen.id);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) avoidedAllergens.add(allergen.id);
      else avoidedAllergens.delete(allergen.id);
      writeStorage(STORAGE_KEYS.allergens, [...avoidedAllergens]);
      onChange();
    });
    return createElement("label", { className: "chip" }, [
      checkbox,
      createElement("span", { text: allergen.name }),
    ]);
  });
  container.replaceChildren(...chips);
}
