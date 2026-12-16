// Menü ve Fit Tabak sayfaları: arama, filtreleme, sıralama ve favoriler.
// Hangi menünün gösterileceği body etiketindeki data-menu değerinden okunur.

const menuType = document.body.dataset.menu;
const searchInput = document.querySelector("#search");
const filtersToggle = document.querySelector("#filters-toggle");
const filtersPanel = document.querySelector("#filters-panel");
const categoryNav = document.querySelector("#category-nav");
const dietSelect = document.querySelector("#diet");
const sortSelect = document.querySelector("#sort");
const kcalRange = document.querySelector("#max-kcal");
const kcalOutput = document.querySelector("#max-kcal-output");
const allergenOptions = document.querySelector("#allergen-options");
const onlyFavoritesCheckbox = document.querySelector("#only-favorites");
const onlyHandmadeCheckbox = document.querySelector("#only-handmade");
const menuStatus = document.querySelector("#menu-status");
const dishList = document.querySelector("#dish-list");

let menuData = null;
let menuDishes = [];
let selectedCategory = "";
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
      (!selectedCategory || dish.category === selectedCategory) &&
      isSuitableForDiet(dish.items, menuData.ingredients, dietSelect.value) &&
      dish.totals.kcal <= maxKcal &&
      ![...avoidedAllergens].some((allergenId) => dish.allergenIds.has(allergenId)) &&
      (!onlyHandmadeCheckbox.checked || dish.handmade === true) &&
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

// "Lazanya yaprağı, dana kıyma": ilk malzeme ve özel adlar dışındakiler küçük harfle başlar.
const PROPER_NAMES = /^(Adana|Antep|Belçika|Lotus|Sezar)/;

function formatIngredientNames([firstName, ...otherNames]) {
  const formattedNames = otherNames.map((name) =>
    PROPER_NAMES.test(name) ? name : name.toLocaleLowerCase("tr")
  );
  return [firstName, ...formattedNames].join(", ");
}

function createMacroList(totals) {
  const macros = [
    ["Protein", totals.protein],
    ["Karb.", totals.carb],
    ["Yağ", totals.fat],
  ];
  return createElement(
    "dl",
    { className: "macros" },
    macros.map(([label, grams]) =>
      createElement("div", {}, [
        createElement("dt", { text: label }),
        createElement("dd", { text: `${Math.round(grams)} g` }),
      ])
    )
  );
}

function createDishCard(dish) {
  const plate = createPlate(menuData.ingredients);
  plate.update(dish.items);

  const allergenNames = getAllergenNames(dish.allergenIds, menuData);
  const detailButton = createElement("button", {
    className: "button button--outline button--small",
    text: "İçindekileri gör",
    attributes: { type: "button", "aria-label": `${dish.name}: içindekileri gör` },
  });
  detailButton.addEventListener("click", () => openDishDialog(dish, menuData));

  const media = createElement("div", { className: "dish-card__media" }, [
    createElement("img", {
      attributes: {
        src: dish.photo.src,
        alt: dish.photo.alt,
        width: 800,
        height: 600,
        loading: "lazy",
      },
    }),
    plate.element,
  ]);
  if (dish.handmade) {
    media.append(createElement("span", { className: "badge", text: "El yapımı" }));
  }

  const content = createElement("div", { className: "dish-card__body" }, [
    createElement("h3", { text: dish.name }),
    createElement("p", {
      className: "dish-card__ingredients",
      text: formatIngredientNames(dish.ingredientNames),
    }),
    createMacroList(dish.totals),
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
    media,
    content,
    createFavoriteButton(dish),
  ]);
}

// Ana menü kategorilerinde başlığın arkasında fotoğraf vardır, Fit Tabak'ta yalnızca başlık.
function createGroupHeading(category) {
  const title = createElement("h2", { text: category.name });
  if (!category.image) return title;
  return createElement("div", { className: "group-banner" }, [
    createElement("img", {
      attributes: { src: category.image, alt: category.alt, width: 640, height: 640, loading: "lazy" },
    }),
    title,
  ]);
}

function createDishGroup(category, dishes) {
  const grid = createElement("div", { className: "dish-grid" }, dishes.map(createDishCard));
  const children = category ? [createGroupHeading(category), grid] : [grid];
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
    dishList.replaceChildren(createDishGroup(null, visibleDishes));
    return;
  }
  const groups = menuData.categories[menuType]
    .map((category) => ({
      category,
      dishes: visibleDishes.filter((dish) => dish.category === category.id),
    }))
    .filter((group) => group.dishes.length > 0)
    .map((group) => createDishGroup(group.category, group.dishes));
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

function selectCategory(categoryId) {
  selectedCategory = categoryId;
  [...categoryNav.children].forEach((button) => {
    const isSelected = button.dataset.category === categoryId;
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });
}

function renderCategoryNav(categories) {
  const buttons = [{ id: "", name: "Tümü" }, ...categories].map((category) => {
    const button = createElement("button", {
      className: "category-nav__button",
      text: category.name,
      attributes: { type: "button", "data-category": category.id },
    });
    button.addEventListener("click", () => {
      selectCategory(category.id);
      renderDishes();
    });
    return button;
  });
  categoryNav.replaceChildren(...buttons);
}

// menu.html?yemek=trilece adresi o yemeğin ayrıntısını açar.
function openRequestedDish() {
  const requestedId = new URLSearchParams(window.location.search).get("yemek");
  const dish = menuDishes.find(({ id }) => id === requestedId);
  if (dish) openDishDialog(dish, menuData);
}

// Ana sayfadaki bağlantılar filtreyi adresle seçer: menu.html?kategori=et
function applyAddressFilters() {
  const parameters = new URLSearchParams(window.location.search);
  const requestedCategory = parameters.get("kategori");
  const isKnownCategory = menuData.categories[menuType].some(({ id }) => id === requestedCategory);
  selectCategory(isKnownCategory ? requestedCategory : "");
  selectIfAvailable(dietSelect, parameters.get("diyet"));
  selectIfAvailable(sortSelect, parameters.get("siralama"));
  onlyHandmadeCheckbox.checked = parameters.get("elyapimi") === "evet";
  if (window.location.hash === "#filtreler") setFiltersOpen(true);
}

function setupMenu(data) {
  menuData = data;
  menuDishes = prepareDishes(data);
  avoidedAllergens = readAvoidedAllergens(data);

  renderCategoryNav(data.categories[menuType]);

  const highestKcal = Math.max(...menuDishes.map((dish) => dish.totals.kcal));
  kcalRange.max = String(Math.ceil(highestKcal / 50) * 50);
  kcalRange.defaultValue = kcalRange.max;
  kcalRange.value = kcalRange.max;

  renderAllergenOptions(allergenOptions, data, avoidedAllergens, renderDishes);
  applyAddressFilters();

  searchInput.addEventListener("input", renderDishes);
  kcalRange.addEventListener("input", renderDishes);
  [dietSelect, sortSelect, onlyHandmadeCheckbox, onlyFavoritesCheckbox].forEach((control) => {
    control.addEventListener("change", renderDishes);
  });

  renderDishes();
  openRequestedDish();
}

filtersToggle.addEventListener("click", () => {
  setFiltersOpen(!filtersPanel.classList.contains("is-open"));
});

filtersPanel.addEventListener("submit", (event) => event.preventDefault());

filtersPanel.addEventListener("reset", (event) => {
  event.preventDefault();
  if (!menuData) return;
  searchInput.value = "";
  selectCategory("");
  dietSelect.value = "";
  sortSelect.value = "";
  kcalRange.value = kcalRange.max;
  onlyHandmadeCheckbox.checked = false;
  onlyFavoritesCheckbox.checked = false;
  avoidedAllergens.clear();
  writeStorage(STORAGE_KEYS.allergens, []);
  renderAllergenOptions(allergenOptions, menuData, avoidedAllergens, renderDishes);
  renderDishes();
});

loadMenuData(menuStatus, setupMenu);
