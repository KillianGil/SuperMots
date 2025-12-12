/**
 * SuperMots - Configuration
 * Constantes et types de cartes
 */

// Couleurs des joueurs avec thèmes
const COLORS = [
    { 
        name: 'blue', 
        header: 'bg-header-blue', 
        btn: 'btn-blue', 
        bg: 'bg-blue-500', 
        hex: '#3B82F6' 
    },
    { 
        name: 'pink', 
        header: 'bg-header-pink', 
        btn: 'btn-primary', 
        bg: 'bg-pink-500', 
        hex: '#F43F5E' 
    },
    { 
        name: 'green', 
        header: 'bg-header-green', 
        btn: 'btn-green', 
        bg: 'bg-green-500', 
        hex: '#10B981' 
    },
    { 
        name: 'yellow', 
        header: 'bg-header-yellow', 
        btn: 'btn-yellow', 
        bg: 'bg-yellow-500', 
        hex: '#F59E0B' 
    },
    { 
        name: 'purple', 
        header: 'bg-header-purple', 
        btn: 'btn-purple', 
        bg: 'bg-purple-500', 
        hex: '#8B5CF6' 
    }
];

// Types de cartes avec leurs propriétés
const CARD_TYPES = {
    REVERSE: { 
        id: 'REVERSE', 
        label: 'Inverse', 
        icon: 'fa-exchange-alt', 
        color: 'btn-blue', 
        short: 'Sens' 
    },
    SKIP: { 
        id: 'SKIP', 
        label: 'Bloque', 
        icon: 'fa-ban', 
        color: 'btn-orange', 
        short: 'Stop' 
    },
    DOUBLE: { 
        id: 'DOUBLE', 
        label: 'Double', 
        icon: 'fa-angle-double-up', 
        color: 'btn-yellow', 
        short: 'x2' 
    },
    REMOVE: { 
        id: 'REMOVE', 
        label: 'Gomme', 
        icon: 'fa-eraser', 
        color: 'bg-slate-300 text-slate-600 border-slate-400', 
        short: '-1' 
    },
    BOMB: { 
        id: 'BOMB', 
        label: 'Bombe', 
        icon: 'fa-bomb', 
        color: 'btn-purple', 
        short: 'Mix' 
    },
    FINISH: { 
        id: 'FINISH', 
        label: 'FINIR', 
        icon: 'fa-flag-checkered', 
        color: 'btn-primary', 
        short: 'FIN' 
    },
    LETTER: { 
        id: 'LETTER', 
        label: 'Lettre', 
        icon: '', 
        color: 'btn-orange', 
        short: '' 
    }
};

// Pool de cartes pour la distribution
const DECK_POOL = ['REVERSE', 'SKIP', 'DOUBLE', 'REMOVE', 'BOMB', 'REVERSE', 'SKIP'];

// Alphabet pour la roue
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
