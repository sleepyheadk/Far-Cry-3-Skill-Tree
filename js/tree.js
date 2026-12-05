import { BRANCHES, loadSkills } from "./data.js";

const TREE_STORAGE_KEY = "skill-tree-state";
const MAX_POINTS = 54;

async function loadTree() {
    const skills = await loadSkills();

    const branches = BRANCHES.map(branch => branch.key);

    const styleNames = {
        heron: "Стрелок: дальний бой",
        shark: "Штурмовик: натиск и выносливость",
        spider: "Охотник: скрытность и выживание"
    };

    const branchNames = Object.fromEntries(
        BRANCHES.map(branch => [branch.key, branch.name])
    );

    // Элементы страницы
    const content = document.getElementById("branch-content");
    const slider = document.getElementById("starting-points");
    const resetButton = document.getElementById("reset");
    const currentPoints = document.getElementById("current-points");
    const battleStyle = document.getElementById("battle-style");

    const branchPoints = {
        heron: document.getElementById("point-heron"),
        shark: document.getElementById("point-shark"),
        spider: document.getElementById("point-spider")
    };

    const tabs = {
        heron: document.getElementById("branch-heron"),
        shark: document.getElementById("branch-shark"),
        spider: document.getElementById("branch-spider")
    };

    // ---------- Данные ----------

    const allSkills = branches.flatMap(branch => skills[branch]);
    const skillIds = new Set(allSkills.map(skill => skill.id));

    // Состояние: сколько всего очков и какие навыки активны
    const state = loadState();

    // Кнопки навыков текущей ветки: id -> кнопка
    let skillButtons = new Map();

    // ---------- Сохранение ----------

    function loadState() {
        try {
            const saved = JSON.parse(localStorage.getItem(TREE_STORAGE_KEY));

            // Оставляем только навыки, которые есть в json
            const active = new Set(
                (saved.active || []).filter(id => skillIds.has(id))
            );

            // Очков не может быть меньше, чем уже потрачено
            const total = Math.min(
                MAX_POINTS,
                Math.max(Number(saved.total) || 0, active.size)
            );

            return { total, active };
        } catch {
            return { total: 0, active: new Set() };
        }
    }

    function saveState() {
        try {
            localStorage.setItem(TREE_STORAGE_KEY, JSON.stringify({
                total: state.total,
                active: [...state.active]
            }));
        } catch {
            // хранилище недоступно, страница продолжит работать без сохранения
        }
    }

    // ---------- Логика ----------

    function getAvailable() {
        return state.total - state.active.size;
    }

    function isPrerequisiteActive(skill) {
        return skill.prerequisites.every(id => state.active.has(id));
    }

    function canActivate(skill) {
        return getAvailable() > 0 && isPrerequisiteActive(skill);
    }

    // Деактивирует навык и все активные навыки, которые от него зависят
    function deactivate(id) {
        state.active.delete(id);

        for (const skill of allSkills) {
            if (skill.prerequisites.includes(id) && state.active.has(skill.id)) {
                deactivate(skill.id);
            }
        }
    }

    function toggleSkill(skill) {
        if (state.active.has(skill.id)) {
            deactivate(skill.id);
        } else if (canActivate(skill)) {
            state.active.add(skill.id);
        } else {
            return;
        }

        saveState();
        updateUI();
    }

    function countByBranch() {
        const counts = {};

        for (const branch of branches) {
            counts[branch] = skills[branch].filter(
                skill => state.active.has(skill.id)
            ).length;
        }

        return counts;
    }

    function getBattleStyle(counts) {
        const max = Math.max(...branches.map(branch => counts[branch]));

        if (max === 0) {
            return "пока не определён";
        }

        const leaders = branches.filter(branch => counts[branch] === max);

        if (leaders.length === 1) {
            return styleNames[leaders[0]];
        }

        if (leaders.length === 3) {
            return "Универсал: всесторонне развитый боец";
        }

        return "Гибрид: " + leaders.map(branch => branchNames[branch]).join(" и ");
    }

    // ---------- Обновление интерфейса ----------

    function updateUI() {
        const counts = countByBranch();

        currentPoints.textContent = getAvailable();

        for (const branch of branches) {
            branchPoints[branch].textContent = counts[branch];
        }

        battleStyle.textContent = getBattleStyle(counts);

        // Слайдер можно двигать, только пока нет активных навыков
        slider.value = state.total;
        slider.disabled = state.active.size > 0;

        // Состояние кнопок навыков текущей ветки
        for (const [id, button] of skillButtons) {
            const skill = allSkills.find(item => item.id === id);
            const isActive = state.active.has(id);

            button.classList.toggle("skill-button--active", isActive);
            button.classList.toggle(
                "skill-button--locked",
                !isActive && !isPrerequisiteActive(skill)
            );
            button.setAttribute("aria-pressed", isActive);
        }

        // Линия подсвечивается, если навык, к которому она ведёт, активен
        for (const line of content.querySelectorAll(".tree__line")) {
            line.classList.toggle(
                "tree__line--active",
                state.active.has(line.dataset.skill)
            );
        }
    }

    // ---------- Отрисовка дерева ----------

    function drawConnections(branchSkills) {
        // Размеры сетки берём из CSS, чтобы не дублировать числа
        const styles = getComputedStyle(content);
        const buttonSize = parseFloat(styles.getPropertyValue("--node-size"));
        const gap = parseFloat(styles.getPropertyValue("--node-gap"));

        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.classList.add("tree__connections");

        for (const skill of branchSkills) {
            if (skill.prerequisites.length === 0) {
                continue;
            }

            const prerequisite = branchSkills.find(
                item => item.id === skill.prerequisites[0]
            );

            if (!prerequisite) {
                continue;
            }

            const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
            line.classList.add("tree__line");
            line.dataset.skill = skill.id;

            const x1 = (prerequisite.col - 1) * (buttonSize + gap) + buttonSize / 2;
            const y1 = (prerequisite.row - 1) * (buttonSize + gap) + buttonSize / 2;
            const x2 = (skill.col - 1) * (buttonSize + gap) + buttonSize / 2;
            const y2 = (skill.row - 1) * (buttonSize + gap) + buttonSize / 2;

            line.setAttribute("x1", x1);
            line.setAttribute("y1", y1);
            line.setAttribute("x2", x2);
            line.setAttribute("y2", y2);

            svg.appendChild(line);
        }

        // SVG первым, чтобы он был под кнопками
        content.prepend(svg);
    }

    function showBranch(branchName) {
        content.innerHTML = "";
        skillButtons = new Map();

        const branchSkills = skills[branchName];

        content.className = `tree__canvas tree__canvas--${branchName}`;
        content.style.setProperty("--cols", Math.max(...branchSkills.map(skill => skill.col)));
        content.style.setProperty("--rows", Math.max(...branchSkills.map(skill => skill.row)));

        for (const skill of branchSkills) {
            const skillButton = document.createElement("button");

            skillButton.classList.add("skill-button");
            skillButton.type = "button";
            skillButton.title = skill.name;

            skillButton.style.gridRow = skill.row;
            skillButton.style.gridColumn = skill.col;

            const image = document.createElement("img");
            image.classList.add("skill-button__image");
            image.src = skill.image;
            image.alt = skill.name;

            skillButton.appendChild(image);
            skillButton.addEventListener("click", () => toggleSkill(skill));

            content.appendChild(skillButton);
            skillButtons.set(skill.id, skillButton);
        }

        drawConnections(branchSkills);

        for (const branch of branches) {
            const isActive = branch === branchName;
            tabs[branch].classList.toggle("branch-tabs__button--active", isActive);
            tabs[branch].setAttribute("aria-pressed", isActive);
        }

        updateUI();
    }

    // ---------- События ----------

    for (const branch of branches) {
        tabs[branch].addEventListener("click", () => showBranch(branch));
    }

    slider.addEventListener("input", () => {
        state.total = Number(slider.value);
        saveState();
        updateUI();
    });

    resetButton.addEventListener("click", () => {
        state.total = 0;
        state.active.clear();
        saveState();
        updateUI();
    });

    // При загрузке показываем Цаплю
    showBranch("heron");
}

loadTree();