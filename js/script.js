const POKEAPI_BASE_URL = "https://pokeapi.co/api/v2";

async function initListPage() {
  const randomButton = document.getElementById("random-button");
  const randomDisplay = document.getElementById("random-display");
  const pokemonListScroll = document.getElementById("pokemon-list-scroll");

  if (randomButton && pokemonListScroll) {
    randomButton.addEventListener("click", () => {
      fetchRandomPokemon(randomDisplay);
    });

    fetchRandomPokemon(randomDisplay);

    fetchAllPokemon(pokemonListScroll);
  }
}

async function fetchRandomPokemon(displayElement) {
  displayElement.innerHTML = "Cargando Pokémon...";
  try {
    const randomId = Math.floor(Math.random() * 1000) + 1;
    const [response, speciesResponse] = await Promise.all([
      fetch(`${POKEAPI_BASE_URL}/pokemon/${randomId}`),
      fetch(`${POKEAPI_BASE_URL}/pokemon-species/${randomId}`),
    ]);
    const pokemonData = await response.json();
    const speciesData = await speciesResponse.json();

    const name = pokemonData.name.toUpperCase();
    const imageUrl = pokemonData.sprites.front_default;

    const descriptionEntry = speciesData.flavor_text_entries.find(
      (entry) => entry.language.name === "es"
    );
    const description = descriptionEntry
      ? descriptionEntry.flavor_text.replace(/\n/g, " ")
      : "No se encontró descripción.";

    displayElement.innerHTML = `
            <h3>${name} (ID: ${pokemonData.id})</h3>
            <img src="${imageUrl}" alt="${name}" title="${name}">
            <p>**Descripción:** ${description}</p>
            <p>Tipo: ${pokemonData.types.map((t) => t.type.name).join(", ")}</p>
            <button onclick="window.location.href='detalles.html?name=${
              pokemonData.name
            }'">Ver Detalles</button>
        `;
  } catch (error) {
    console.error("Error al obtener el Pokémon aleatorio:", error);
    displayElement.innerHTML = "<p>Error al cargar el Pokémon aleatorio.</p>";
  }
}

// Helpers
function getParam(key) {
  const params = new URLSearchParams(window.location.search);
  return params.get(key);
}

// Página principal: 6 Pokémon al azar
async function initHomePage() {
  const grid = document.getElementById("grid-random-six");
  const refresh = document.getElementById("refresh-six");
  if (!grid || !refresh) return;

  async function renderSix() {
    grid.innerHTML = "<p>Cargando 6 Pokémon…</p>";
    const ids = new Set();
    while (ids.size < 6) ids.add(Math.floor(Math.random() * 905) + 1);
    const results = await Promise.all(
      Array.from(ids).map((id) =>
        fetch(`${POKEAPI_BASE_URL}/pokemon/${id}`).then((r) => r.json())
      )
    );
    grid.innerHTML = "";
    results.forEach((p) => {
      const img =
        (p.sprites.other &&
          p.sprites.other["official-artwork"] &&
          p.sprites.other["official-artwork"].front_default) ||
        p.sprites.front_default;
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
                <img src="${img}" alt="${p.name}">
                <div style="text-transform:capitalize; font-weight:600;">${p.name}</div>
            `;
      card.addEventListener("click", () => {
        window.location.href = `view/detalles.html?name=${p.name}`;
      });
      grid.appendChild(card);
    });
  }

  refresh.addEventListener("click", renderSix);
  renderSix();
}

// Lista de nombres con búsqueda y paginación
async function initNamesPage() {
  const list = document.getElementById("pokemon-list-scroll");
  const searchInput = document.getElementById("search-input");
  const clearBtn = document.getElementById("clear-search");
  const prevBtn = document.getElementById("prev-page");
  const nextBtn = document.getElementById("next-page");
  const pageInfo = document.getElementById("page-info");
  if (!list || !searchInput || !clearBtn || !prevBtn || !nextBtn || !pageInfo)
    return;

  let allPokemon = [];
  let filtered = [];
  let page = 1;
  const pageSize = 30;

  function renderPage() {
    list.innerHTML = "";
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const pageItems = filtered.slice(start, end);
    if (pageItems.length === 0) {
      list.innerHTML = "<p>No hay resultados.</p>";
    } else {
      pageItems.forEach(({ name, url }) => {
        const item = document.createElement("div");
        item.className = "pokemon-item";
        item.textContent = name;
        item.addEventListener("click", () => {
          window.location.href = `detalles.html?name=${name}`;
        });
        list.appendChild(item);
      });
    }
    pageInfo.textContent = `Página ${page} de ${Math.max(
      1,
      Math.ceil(filtered.length / pageSize)
    )}`;
    prevBtn.disabled = page <= 1;
    nextBtn.disabled = end >= filtered.length;
  }

  function doFilter() {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) {
      filtered = allPokemon;
    } else {
      filtered = allPokemon.filter(
        ({ name }, idx) => name.includes(q) || q === String(idx + 1)
      );
    }
    page = 1;
    renderPage();
  }

  searchInput.addEventListener("input", doFilter);
  clearBtn.addEventListener("click", () => {
    searchInput.value = "";
    doFilter();
  });
  prevBtn.addEventListener("click", () => {
    if (page > 1) {
      page--;
      renderPage();
    }
  });
  nextBtn.addEventListener("click", () => {
    if (page * pageSize < filtered.length) {
      page++;
      renderPage();
    }
  });

  list.innerHTML = "<p>Cargando lista completa…</p>";
  try {
    const res = await fetch(`${POKEAPI_BASE_URL}/pokemon?offset=0&limit=20000`);
    const data = await res.json();
    allPokemon = data.results;
    filtered = allPokemon;
    renderPage();
  } catch (e) {
    console.error(e);
    list.innerHTML = "<p>Error al cargar la lista.</p>";
  }
}

// Detalle de Pokémon
async function initDetailPage() {
  const container = document.getElementById("pokemon-detail-container");
  if (!container) return;
  const name = getParam("name");
  if (!name) {
    container.innerHTML = "<h2>Error: No se especificó un Pokémon.</h2>";
    return;
  }
  await fetchPokemonDetails(name, container);
}

async function fetchPokemonDetails(name, container) {
  container.innerHTML = `<h2>Cargando detalles de ${name.toUpperCase()}...</h2>`;
  try {
    const [pokemonResponse] = await Promise.all([
      fetch(`${POKEAPI_BASE_URL}/pokemon/${name}`),
    ]);

    const pokemonData = await pokemonResponse.json();
    const imageUrl =
      (pokemonData.sprites.other &&
        pokemonData.sprites.other["official-artwork"] &&
        pokemonData.sprites.other["official-artwork"].front_default) ||
      pokemonData.sprites.front_default;

    const statsHtml = pokemonData.stats
      .map(
        (stat) => `
            <tr>
                <td>${stat.stat.name.toUpperCase().replace("-", " ")}</td>
                <td>${stat.base_stat}</td>
            </tr>
        `
      )
      .join("");

    container.innerHTML = `
            <h2 style="text-transform:uppercase">${pokemonData.name}</h2>
            <img src="${imageUrl}" alt="${pokemonData.name}" title="${
      pokemonData.name
    }">
            <p><strong>ID Pokédex:</strong> ${pokemonData.id}</p>
            <p><strong>Tipo(s):</strong> ${pokemonData.types
              .map((t) => t.type.name)
              .join(", ")}</p>
            <p><strong>Altura:</strong> ${pokemonData.height / 10} m</p>
            <h3>Estadísticas Base</h3>
            <table>
                <thead>
                    <tr><th>Estadística</th><th>Valor</th></tr>
                </thead>
                <tbody>
                    ${statsHtml}
                </tbody>
            </table>
            <p>
                <a class="btn" href="evolucion.html?name=${
                  pokemonData.name
                }">Ver evoluciones →</a>
            </p>
        `;
  } catch (error) {
    console.error(`Error al obtener detalles de ${name}:`, error);
    container.innerHTML = `<h2>Error al cargar los detalles de ${name}.</h2>`;
  }
}

// Página de evolución
async function initEvolutionPage() {
  const display = document.getElementById("evolution-display");
  if (!display) return;
  const name = getParam("name");
  const back = document.getElementById("back-to-detail");
  if (back && name) back.href = `detalles.html?name=${name}`;
  if (!name) {
    display.innerHTML = "<p>Falta el parámetro name.</p>";
    return;
  }
  try {
    const species = await fetch(
      `${POKEAPI_BASE_URL}/pokemon-species/${name}`
    ).then((r) => r.json());
    await renderEvolutionChain(
      species.evolution_chain && species.evolution_chain.url,
      display
    );
  } catch (e) {
    console.error(e);
    display.innerHTML = "<p>Error al cargar evoluciones.</p>";
  }
}

async function renderEvolutionChain(evolutionUrl, container) {
  if (!evolutionUrl) {
    container.innerHTML =
      "<h3>Cadena de Evolución</h3><p>Sin datos de evolución.</p>";
    return;
  }
  const data = await fetch(evolutionUrl).then((r) => r.json());
  container.innerHTML = "<h3>Cadena de Evolución</h3>";

  async function addStep(speciesName) {
    const p = await fetch(`${POKEAPI_BASE_URL}/pokemon/${speciesName}`).then(
      (r) => r.json()
    );
    const img =
      (p.sprites.other &&
        p.sprites.other["official-artwork"] &&
        p.sprites.other["official-artwork"].front_default) ||
      p.sprites.front_default;
    const types = p.types.map((t) => t.type.name).join(", ");
    container.insertAdjacentHTML(
      "beforeend",
      `
            <div class="evolution-step">
                <img src="${img}" alt="${p.name}">
                <p style="text-transform:capitalize; font-weight:600;">${p.name}</p>
                <small>Tipos: ${types}</small>
            </div>
        `
    );
  }

  async function traverse(node) {
    await addStep(node.species.name);
    if (node.evolves_to && node.evolves_to.length) {
      container.insertAdjacentHTML(
        "beforeend",
        '<span style="font-size: 30px; margin: 0 10px;">→</span>'
      );
      for (const n of node.evolves_to) {
        await traverse(n);
      }
    }
  }
  await traverse(data.chain);
}

// Arranque por presencia de elementos (más robusto)
document.addEventListener("DOMContentLoaded", () => {
  if (
    typeof initHomePage === "function" &&
    document.getElementById("grid-random-six")
  )
    initHomePage();
  if (
    typeof initNamesPage === "function" &&
    document.getElementById("pokemon-list-scroll") &&
    document.getElementById("search-input")
  )
    initNamesPage();
  if (
    typeof initDetailPage === "function" &&
    document.getElementById("pokemon-detail-container")
  )
    initDetailPage();
  if (
    typeof initEvolutionPage === "function" &&
    document.getElementById("evolution-display")
  )
    initEvolutionPage();
});
