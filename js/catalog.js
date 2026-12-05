async function loadCatalog() {
    const response = await fetch("data/skills.json");
    const skills = await response.json();

    const branches = [
        { key: "heron", name: "Цапля" },
        { key: "shark", name: "Акула" },
        { key: "spider", name: "Паук" }
    ];

    const searchForm = document.getElementById("catalog-search");
    const searchInput = document.getElementById("skill-search");
    const results = document.getElementById("catalog-results");

    function showSkills(searchText = "") {
        // Очищаем предыдущие результаты
        results.innerHTML = "";

        const query = searchText.trim().toLowerCase();

        let foundSkills = 0;

        // Проходим по всем трём веткам
        for (const branch of branches) {
            const branchSkills = skills[branch.key];

            // Ищем навыки, в названии которых есть искомый текст
            const filteredSkills = branchSkills.filter(skill =>
                skill.name.toLowerCase().includes(query)
            );

            // Пропускаем ветки без подходящих навыков
            if (filteredSkills.length === 0) {
                continue;
            }

            // Секция ветки (модификатор задаёт цвет ветки)
            const section = document.createElement("section");
            section.classList.add("catalog__section", `catalog__section--${branch.key}`);

            const heading = document.createElement("h2");
            heading.classList.add("catalog__branch-title");
            heading.textContent = branch.name;

            const grid = document.createElement("div");
            grid.classList.add("catalog__grid");

            // Карточка для каждого подходящего навыка
            for (const skill of filteredSkills) {
                const card = document.createElement("article");
                card.classList.add("skill-card");

                const image = document.createElement("img");
                image.src = skill.image;
                image.alt = "";
                image.classList.add("skill-card__image");

                const title = document.createElement("h3");
                title.classList.add("skill-card__title");
                title.textContent = skill.name;

                const description = document.createElement("p");
                description.classList.add("skill-card__text");
                description.textContent = skill.description;

                card.appendChild(image);
                card.appendChild(title);
                card.appendChild(description);

                grid.appendChild(card);

                foundSkills++;
            }

            section.appendChild(heading);
            section.appendChild(grid);

            results.appendChild(section);
        }

        // Сообщение, если ничего не найдено
        if (foundSkills === 0) {
            const message = document.createElement("p");
            message.classList.add("catalog__empty");
            message.textContent = "Навыки не найдены.";

            results.appendChild(message);
        }
    }

    // Фильтруем при вводе
    searchInput.addEventListener("input", () => {
        showSkills(searchInput.value);
    });

    // Отправка формы без перезагрузки страницы
    searchForm.addEventListener("submit", event => {
        event.preventDefault();
        showSkills(searchInput.value);
    });

    // При открытии страницы показываем все навыки
    showSkills();
}

loadCatalog();