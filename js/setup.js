/**
 * SuperMots - Setup
 * Gestion de la configuration initiale du jeu
 */

const setup = {
    players: 4,
    rounds: 5,
    currentSetupPlayer: 1,
    playerData: [],
    selectedAvatar: null,

    /**
     * Initialise le setup
     */
    init() {
        this.updateButtons();
        this.updateRoundsUI();
    },

    /**
     * Change le nombre de joueurs
     * @param {number} n - Nombre de joueurs (2-4)
     */
    setPlayers(n) {
        this.players = n;
        this.updateButtons();
    },

    /**
     * Change le nombre de manches
     * @param {number} n - Nombre de manches
     */
    setRounds(n) {
        this.rounds = n;
        this.updateRoundsUI();
    },

    /**
     * Met à jour les boutons de sélection des joueurs
     */
    updateButtons() {
        [2, 3, 4].forEach(i => {
            const el = getEl(`btn-p${i}`);
            if (!el) return;

            if (i === this.players) {
                el.className = 'flex-1 btn-pill btn-pill-active py-3';
            } else {
                el.className = 'flex-1 btn-pill btn-pill-inactive py-3';
            }
        });
    },

    /**
     * Met à jour les boutons de sélection des manches
     */
    updateRoundsUI() {
        [3, 5, 10].forEach(i => {
            const el = getEl(`btn-r${i}`);
            if (!el) return;

            if (i === this.rounds) {
                el.className = 'flex-1 btn-pill btn-pill-active py-3';
            } else {
                el.className = 'flex-1 btn-pill btn-pill-inactive py-3';
            }
        });
    },

    /**
     * Démarre le flow de configuration des joueurs
     */
    startPlayerSetup() {
        this.currentSetupPlayer = 1;
        this.playerData = [];
        this.selectedAvatar = null;
        this.showPlayerSetupScreen();
    },

    /**
     * Affiche l'écran de configuration du joueur actuel
     */
    showPlayerSetupScreen() {
        // Hide home, show setup
        const home = getEl('screen-home');
        const setup = getEl('screen-player-setup');

        if (home) home.classList.add('hidden');
        if (setup) setup.classList.remove('hidden');

        // Update player number
        const numEl = getEl('setup-player-num');
        const totalEl = getEl('setup-total-players');
        if (numEl) numEl.innerText = this.currentSetupPlayer;
        if (totalEl) totalEl.innerText = this.players;

        // Clear inputs
        const nameInput = getEl('setup-player-name');
        if (nameInput) {
            nameInput.value = '';
            nameInput.placeholder = `Joueur ${this.currentSetupPlayer}`;
            setTimeout(() => nameInput.focus(), 100);
        }

        // Reset avatar selection
        this.selectedAvatar = null;
        document.querySelectorAll('.avatar-option').forEach(btn => {
            btn.classList.remove('selected');
        });

        // Update button text
        const btn = getEl('btn-setup-next');
        if (btn) {
            if (this.currentSetupPlayer === this.players) {
                btn.innerHTML = 'Commencer <i class="fas fa-play ml-2"></i>';
            } else {
                btn.innerHTML = 'Suivant <i class="fas fa-arrow-right ml-2"></i>';
            }
        }
    },

    /**
     * Sélectionne un avatar
     * @param {HTMLElement} el - L'élément cliqué
     */
    selectAvatar(el) {
        // Remove previous selection
        document.querySelectorAll('.avatar-option').forEach(btn => {
            btn.classList.remove('selected');
        });

        // Select new
        el.classList.add('selected');
        this.selectedAvatar = el.getAttribute('data-avatar');
    },

    /**
     * Passe au joueur suivant ou démarre le jeu
     */
    nextPlayer() {
        const nameInput = getEl('setup-player-name');
        const name = nameInput?.value.trim() || `Joueur ${this.currentSetupPlayer}`;

        // Save player data
        this.playerData.push({
            name: name,
            avatar: this.selectedAvatar
        });

        if (this.currentSetupPlayer < this.players) {
            // Next player
            this.currentSetupPlayer++;
            this.showPlayerSetupScreen();
        } else {
            // All players done, start game
            this.completeSetup();
        }
    },

    /**
     * Termine la configuration et lance le jeu
     */
    completeSetup() {
        // Hide setup screen
        const setup = getEl('screen-player-setup');
        if (setup) setup.classList.add('hidden');

        // Start the game
        game.init();
    }
};
