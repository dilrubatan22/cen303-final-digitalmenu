// Menü ve Fit Tabak sayfaları: arama, filtreleme, sıralama ve favoriler.
// Hangi menünün gösterileceği body etiketindeki data-menu değerinden okunur.

const menuType = document.body.dataset.menu;
const searchInput = document.querySelector("#search");
const filtersToggle = document.querySelector("#filters-toggle");
const filtersPanel = document.querySelector("#filters-panel");
const categorySelect = document.querySelector("#category");
const dietSelect = document.querySelector("#diet");
const sortSelect = document.querySelector("#sort");
const kcalRange = document.querySelector("#max-kcal");
const kcalOutput = document.querySelector("#max-kcal-output");
const allergenOptions = document.querySelector("#allergen-options");
const onlyFavoritesCheckbox = document.querySelector("#only-favorites");
const menuStatus = document.querySelector("#menu-status");
const dishList = document.querySelector("#dish-list");

let menuData = null;
let menuDishes = [];
let avoidedAllergens = new Set();
const savedFavorites = readStorage(STORAGE_KEYS.favorites, []);
const favoriteIds = new Set(Array.isArray(savedFavorites) ? savedFavorites : []);

// Her yemeğin toplamlarını bir kez hesaplar, filtreler bunları kullanır.
function prepareDishes(data) {
  return data.dishes
    .filter((dish) => dish.menu === menuType)
    .map((dish) => {
      const ingredientNames = dish.items.map((item) => data.ingredients[item.ingredient].name);
      return {
        ...dish,
        ingredientNames,
        totals: calculateTotals(dish.items, data.ingredients),
        allergenIds: findAllergens(dish.items, data.ingredients),
        searchText: normalizeText([dish.name, ...ingredientNames].join(" ")),
      };
    });
}

function hasKcalLimit() {
  return kcalRange.value !== kcalRange.max;
}

function filterDishes() {
  const query = normalizeText(searchInput.value);
  const maxKcal = hasKcalLimit() ? Number(kcalRange.value) : Infinity;

  return menuDishes.filter(
    (dish) =>
      dish.searchText.includes(query) &&
      (!categorySelect.value || dish.category === categorySelect.value) &&
      isSuitableForDiet(dish.items, menuData.ingredients, dietSelect.value) &&
      dish.totals.kcal <= maxKcal &&
      ![...avoidedAllergens].some((allergenId) => dish.allergenIds.has(allergenId)) &&
      (!onlyFavoritesCheckbox.checked || favoriteIds.has(dish.id))
  );
}

function sortDishes(dishes) {
  const comparators = {
    kalori: (first, second) => first.totals.kcal - second.totals.kcal,
    protein: (first, second) => second.totals.protein - first.totals.protein,
    ad: (first, second) => first.name.localeCompare(second.name, "tr"),
  };
  const comparator = comparators[sortSelect.value];
  return comparator ? [...dishes].sort(comparator) : dishes;
}

function createFavoriteButton(dish) {
  const button = createElement("button", { className: "favorite", attributes: { type: "button" } });

  function updateButton() {
    const isFavorite = favoriteIds.has(dish.id);
    button.textContent = isFavorite ? "♥" : "♡";
    button.classList.toggle("is-favorite", isFavorite);
    button.setAttribute("aria-pressed", String(isFavorite));
    button.setAttribute("aria-label", `${dish.name} favorilerimde`);
  }

  button.addEventListener("click", () => {
    if (favoriteIds.has(dish.id)) favoriteIds.delete(dish.id);
    else favoriteIds.add(dish.id);
    writeStorage(STORAGE_KEYS.favorites, [...favoriteIds]);
    updateButton();
    if (onlyFavoritesCheckbox.checked) renderDishes();
  });
  updateButton();
  return button;
}

// "Lazanya yaprağı, dana kıyma": yalnızca ilk malzeme büyük harfle başlar.
function formatIngredientNames([firstName, ...otherNames]) {
  return [firstName, ...otherNames.map((name) => name.toLocaleLowerCase("tr"))].join(", ");
}

function createDishCard(dish) {
  const plate = createPlate(menuData.ingredients);
  plate.update(dish.items);

  const { protein, carb, fat } = dish.totals;
  const macroText = `Protein ${Math.round(protein)}\u00a0g, karbonhidrat ${Math.round(carb)}\u00a0g, yağ ${Math.round(fat)}\u00a0g`;
  const allergenNames = getAllergenNames(dish.allergenIds, menuData);
  const detailButton = createElement("button", {
    className: "button button--outline button--small",
    text: "İçindekileri gör",
    attributes: { type: "button", "aria-label": `${dish.name}: içindekileri gör` },
  });
  detailButton.addEventListener("click", () => openDishDialog(dish, menuData));

  const content = createElement("div", {}, [
    createElement("h3", { text: dish.name }),
    createElement("p", {
      className: "dish-card__ingredients",
      text: formatIngredientNames(dish.ingredientNames),
    }),
    createElement("p", { text: macroText }),
  ]);
  if (allergenNames.length > 0) {
    content.append(
      createElement("p", { className: "contains" }, [
        createElement("strong", { text: "İçerir: " }),
        allergenNames.join(", "),
      ])
    );
  }
  content.append(detailButton);

  return createElement("article", { className: "dish-card" }, [
    plate.element,
    content,
    createFavoriteButton(dish),
  ]);
}

function createDishGroup(title, dishes) {
  const grid = createElement("div", { className: "dish-grid" }, dishes.map(createDishCard));
  const children = title ? [createElement("h2", { text: title }), grid] : [grid];
  return createElement("section", { className: "dish-group" }, children);
}

function renderDishes() {
  const visibleDishes = sortDishes(filterDishes());
  const hiddenCount = menuDishes.length - visibleDishes.length;

  kcalOutput.textContent = hasKcalLimit() ? `${kcalRange.value} kcal` : "sınır yok";

  if (visibleDishes.length === 0) {
    menuStatus.textContent = onlyFavoritesCheckbox.checked && favoriteIds.size === 0
      ? "Henüz favorin yok. Bir yemeğin köşesindeki kalbe basarak ekleyebilirsin."
      : "Bu filtrelere uyan yemek yok. Aramayı kısaltmayı veya bir filtreyi kaldırmayı dene.";
    dishList.replaceChildren();
    return;
  }

  menuStatus.textContent =
    hiddenCount === 0
      ? `${visibleDishes.length} yemek`
      : `${visibleDishes.length} yemek gösteriliyor, ${hiddenCount} yemek filtrelere uymadığı için gizli.`;

  // Sıralama seçildiyse tek liste, seçilmediyse kategori başlıkları gösterilir.
  if (sortSelect.value) {
    dishList.replaceChildren(createDishGroup("", visibleDishes));
    return;
  }
  const groups = menuData.categories[menuType]
    .map((category) => ({
      name: category.name,
      dishes: visibleDishes.filter((dish) => dish.category === category.id),
    }))
    .filter((group) => group.dishes.length > 0)
    .map((group) => createDishGroup(group.name, group.dishes));
  dishList.replaceChildren(...groups);
}

function setFiltersOpen(isOpen) {
  filtersPanel.classList.toggle("is-open", isOpen);
  filtersToggle.setAttribute("aria-expanded", String(isOpen));
  filtersToggle.textContent = isOpen ? "Filtreleri gizle" : "Filtreleri göster";
}

function selectIfAvailable(select, value) {
  const isAvailable = [...select.options].some((option) => option.value === value);
  if (value && isAvailable) select.value = value;
}

// Ana sayfadaki bağlantılar filtreyi adresle seçer: menu.html?kategori=et
function applyAddressFilters() {
  const parameters = new URLSearchParams(window.location.search);
  selectIfAvailable(categorySelect, parameters.get("kategori"));
  selectIfAvailable(dietSelect, parameters.get("diyet"));
  selectIfAvailable(sortSelect, parameters.get("siralama"));
  if (window.location.hash === "#filtreler") setFiltersOpen(true);
}

function setupMenu(data) {
  menuData = data;
  menuDishes = prepareDishes(data);
  avoidedAllergens = readAvoidedAllergens(data);

  data.categories[menuType].forEach((category) => {
    categorySelect.append(
      createElement("option", { text: category.name, attributes: { value: category.id } })
    );
  });

  const highestKcal = Math.max(...menuDishes.map((dish) => dish.totals.kcal));
  kcalRange.max = String(Math.ceil(highestKcal / 50) * 50);
  kcalRange.defaultValue = kcalRange.max;
  kcalRange.value = kcalRange.max;

  renderAllergenOptions(allergenOptions, data, avoidedAllergens, renderDishes);
  applyAddressFilters();

  searchInput.addEventListener("input", renderDishes);
  kcalRange.addEventListener("input", renderDishes);
  [categorySelect, dietSelect, sortSelect, onlyFavoritesCheckbox].forEach((control) => {
    control.addEventListener("change", renderDishes);
  });

  renderDishes();
}

filtersToggle.addEventListener("click", () => {
  setFiltersOpen(!filtersPanel.classList.contains("is-open"));
});

filtersPanel.addEventListener("submit", (event) => event.preventDefault());

filtersPanel.addEventListener("reset", (event) => {
  event.preventDefault();
  if (!menuData) return;
  searchInput.value = "";
  [categorySelect, dietSelect, sortSelect].forEach((select) => {
    select.value = "";
  });
  kcalRange.value = kcalRange.max;
  onlyFavoritesCheckbox.checked = false;
  avoidedAllergens.clear();
  writeStorage(STORAGE_KEYS.allergens, []);
  renderAllergenOptions(allergenOptions, menuData, avoidedAllergens, renderDishes);
  renderDishes();
});

loadMenuData(menuStatus, setupMenu);
