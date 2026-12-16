// Ana sayfa: hareketli tanıtım, el yapımı ürünler ve kategori kartları.

const SHOWCASE_DISH_IDS = [
  "kinoali-salata",
  "kirmizi-meyveli-tartolet",
  "adana-kebap",
  "cikolatali-magnolia",
  "akdeniz-salata",
];
const SHOWCASE_DELAY = 5500;
const SHOWCASE_LABEL_COUNT = 4;
const FEATURED_HANDMADE_IDS = [
  "limonlu-cheesecake",
  "donut",
  "cikolatali-magnolia",
  "karamelli-cikolata",
  "kalpli-kurabiye",
  "syrniki",
  "dubai-cikolatasi",
  "tuzlu-atistirmalik",
];

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Sayıyı eski değerinden yenisine sayarak değiştirir.
function createCounter(element) {
  let currentValue = 0;
  let frameId = 0;

  return function countTo(targetValue) {
    cancelAnimationFrame(frameId);
    const startValue = currentValue;
    const startTime = performance.now();
    const duration = reducedMotion.matches ? 0 : 900;

    function step(now) {
      const progress = duration === 0 ? 1 : Math.min(Math.max((now - startTime) / duration, 0), 1);
      const eased = 1 - (1 - progress) ** 3;
      currentValue = Math.round(startValue + (targetValue - startValue) * eased);
      element.textContent = String(currentValue);
      if (progress < 1) frameId = requestAnimationFrame(step);
    }
    step(startTime);
  };
}

// Etiketlerde tabağın en çok kalori veren malzemeleri, dilimlerin sırasıyla görünür.
function getMainItems(dish, ingredients) {
  const largestItems = [...dish.items]
    .sort(
      (first, second) =>
        calculateKcal(ingredients[second.ingredient], second.grams) -
        calculateKcal(ingredients[first.ingredient], first.grams)
    )
    .slice(0, SHOWCASE_LABEL_COUNT);
  return dish.items.filter((item) => largestItems.includes(item));
}

// Tanıtım: yemekler sırayla gelir, malzemesine dokunulunca kalorisi düşer.
function renderShowcase(dishes, data) {
  const stage = document.querySelector("#showcase-stage");
  const nameElement = document.querySelector("#showcase-name");
  const dots = document.querySelector("#showcase-dots");
  const pauseButton = document.querySelector("#showcase-pause");
  const countTo = createCounter(document.querySelector("#showcase-kcal"));
  let currentIndex = 0;
  let timerId = 0;
  let isPlaying = false;

  function createLabel(item, plate, removedIds, update) {
    const ingredient = data.ingredients[item.ingredient];
    const swatch = createElement("span", { className: "swatch" });
    swatch.style.backgroundColor = ingredient.color;
    const label = createElement(
      "button",
      { className: "showcase__label", attributes: { type: "button", "aria-pressed": "true" } },
      [
        swatch,
        createElement("span", {}, [
          createElement("strong", { text: ingredient.name }),
          createElement("small", {
            text: `${item.grams} g, ${calculateKcal(ingredient, item.grams)} kcal`,
          }),
        ]),
      ]
    );
    label.addEventListener("click", () => {
      setPlaying(false);
      if (removedIds.has(item.ingredient)) removedIds.delete(item.ingredient);
      else removedIds.add(item.ingredient);
      const isRemoved = removedIds.has(item.ingredient);
      label.classList.toggle("is-removed", isRemoved);
      label.setAttribute("aria-pressed", String(!isRemoved));
      update();
    });
    label.addEventListener("mouseenter", () => plate.highlight(item.ingredient, true));
    label.addEventListener("mouseleave", () => plate.highlight(item.ingredient, false));
    return label;
  }

  function showDish(index) {
    currentIndex = (index + dishes.length) % dishes.length;
    const dish = dishes[currentIndex];
    const removedIds = new Set();
    const plate = createPlate(data.ingredients);

    function update() {
      const currentItems = dish.items.filter((item) => !removedIds.has(item.ingredient));
      plate.update(currentItems);
      countTo(calculateTotals(currentItems, data.ingredients).kcal);
    }

    const photo = createElement("img", {
      className: "showcase__photo",
      attributes: { src: dish.photo.src, alt: dish.photo.alt, width: 800, height: 600 },
    });
    const labels = getMainItems(dish, data.ingredients).map((item) =>
      createLabel(item, plate, removedIds, update)
    );
    stage.replaceChildren(plate.element, photo, ...labels);
    nameElement.textContent = dish.name;
    [...dots.children].forEach((dot, dotIndex) => {
      dot.setAttribute("aria-pressed", String(dotIndex === currentIndex));
    });
    update();
  }

  function setPlaying(shouldPlay) {
    isPlaying = shouldPlay;
    clearInterval(timerId);
    if (isPlaying) {
      timerId = setInterval(() => {
        if (!document.hidden) showDish(currentIndex + 1);
      }, SHOWCASE_DELAY);
    }
    pauseButton.textContent = isPlaying ? "Durdur" : "Oynat";
  }

  dots.replaceChildren(
    ...dishes.map((dish, index) => {
      const dot = createElement("button", {
        className: "showcase__dot",
        attributes: { type: "button", "aria-label": `${dish.name} yemeğini göster` },
      });
      dot.addEventListener("click", () => {
        setPlaying(false);
        showDish(index);
      });
      return dot;
    })
  );
  pauseButton.addEventListener("click", () => setPlaying(!isPlaying));

  document.querySelector("#showcase").hidden = false;
  // Sıradaki fotoğraflar geçiş sırasında beklemesin diye önceden indirilir.
  dishes.forEach((dish) => {
    new Image().src = dish.photo.src;
  });
  showDish(0);
  setPlaying(!reducedMotion.matches);
}

function createHandmadeCard(dish, data) {
  const totals = calculateTotals(dish.items, data.ingredients);
  const link = createElement(
    "a",
    { className: "photo-card", attributes: { href: `menu.html?yemek=${dish.id}` } },
    [
      createElement("img", {
        attributes: {
          src: dish.photo.src,
          alt: dish.photo.alt,
          width: 800,
          height: 600,
          loading: "lazy",
        },
      }),
      createElement("span", { className: "photo-card__text" }, [
        createElement("strong", { text: dish.name }),
        createElement("small", { text: `${totals.kcal} kcal` }),
      ]),
    ]
  );
  return createElement("li", {}, [link]);
}

function createCategoryCard(category, dishCount) {
  const link = createElement(
    "a",
    { className: "photo-card", attributes: { href: `menu.html?kategori=${category.id}` } },
    [
      createElement("img", {
        attributes: { src: category.image, alt: category.alt, width: 640, height: 640, loading: "lazy" },
      }),
      createElement("span", { className: "photo-card__text" }, [
        createElement("strong", { text: category.name }),
        createElement("small", { text: `${dishCount} çeşit` }),
      ]),
    ]
  );
  return createElement("li", { className: `category-grid__${category.id}` }, [link]);
}

function renderHome(data) {
  const findDish = (dishId) => data.dishes.find((dish) => dish.id === dishId);
  renderShowcase(SHOWCASE_DISH_IDS.map(findDish), data);

  const handmadeCards = FEATURED_HANDMADE_IDS.map((dishId) =>
    createHandmadeCard(findDish(dishId), data)
  );
  document.querySelector("#handmade-grid").replaceChildren(...handmadeCards);

  const categoryCards = data.categories.ana.map((category) => {
    const dishCount = data.dishes.filter(
      (dish) => dish.menu === "ana" && dish.category === category.id
    ).length;
    return createCategoryCard(category, dishCount);
  });
  document.querySelector("#category-grid").replaceChildren(...categoryCards);
}

loadMenuData(document.querySelector("#home-status"), renderHome);
