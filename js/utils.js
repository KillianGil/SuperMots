/**
 * SuperMots - Utilitaires
 * Fonctions helper pour DOM, animations et notifications
 */

/**
 * Sélecteur DOM simplifié
 * @param {string} id - ID de l'élément
 * @returns {HTMLElement|null}
 */
function getEl(id) {
    return document.getElementById(id);
}

/**
 * Promesse de délai
 * @param {number} ms - Millisecondes à attendre
 * @returns {Promise}
 */
function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Affiche une notification toast
 * @param {string} msg - Message à afficher
 * @param {string} type - Type: 'info', 'success', 'error'
 */
function showToast(msg, type = 'info') {
    const container = getEl('toast-container');
    if (!container) return;

    const div = document.createElement('div');

    let bgColor;
    switch (type) {
        case 'success':
            bgColor = 'bg-green-500';
            break;
        case 'error':
            bgColor = 'bg-red-500';
            break;
        default:
            bgColor = 'bg-slate-600';
    }

    div.className = `px-6 py-3 rounded-full shadow-xl text-white font-bold border-2 border-white toast-anim ${bgColor}`;
    div.innerHTML = msg;

    container.appendChild(div);

    setTimeout(() => div.remove(), 4500);
}

/**
 * Déclenche l'animation confetti
 */
function triggerConfetti() {
    if (typeof confetti === 'function') {
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
        });
    }
}

/**
 * Mélange un tableau (Fisher-Yates)
 * @param {Array} array - Tableau à mélanger
 * @returns {Array} - Nouveau tableau mélangé
 */
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

/**
 * Vérifie si un mot existe dans le dictionnaire français
 * Utilise l'API Wiktionary française
 * @param {string} word - Le mot à vérifier
 * @returns {Promise<{exists: boolean, definition?: string}>}
 */
async function checkFrenchWord(word) {
    if (!word || word.length < 2) {
        return { exists: false };
    }

    const normalizedWord = word.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    try {
        // Use Wiktionary API to check French word
        const response = await fetch(
            `https://fr.wiktionary.org/w/api.php?action=query&titles=${encodeURIComponent(word.toLowerCase())}&format=json&origin=*`
        );

        if (!response.ok) {
            return { exists: null }; // API error, can't verify
        }

        const data = await response.json();
        const pages = data.query?.pages;

        if (pages) {
            const pageId = Object.keys(pages)[0];
            // If pageId is -1, the page doesn't exist
            if (pageId !== '-1') {
                return { exists: true, source: 'Wiktionnaire' };
            }
        }

        return { exists: false };
    } catch (error) {
        console.error('Dictionary check failed:', error);
        return { exists: null }; // Error, can't verify
    }
}
