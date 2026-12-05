// Общие данные для страниц каталога и дерева

export const BRANCHES = [
    { key: "heron", name: "Цапля" },
    { key: "shark", name: "Акула" },
    { key: "spider", name: "Паук" }
];

export async function loadSkills() {
    const response = await fetch("data/skills.json");
    return response.json();
}