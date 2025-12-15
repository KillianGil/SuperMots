/**
 * SuperMots - Game Logic
 * Classe principale du jeu
 */

class Game {
    constructor() {
        this.players = [];
        this.round = 1;
        this.maxRounds = 5;
        this.currentPlayerIndex = 0;
        this.direction = 1;
        this.currentWord = '';
        this.lastPlayerIndex = -1;
        this.lettersToPlay = 1;
        this.pendingReview = null;
        this.isFinalVotingPhase = false;
        this.letterBag = [];
        this.selectedCardIndex = -1;
    }

    // ==========================================
    // INITIALISATION
    // ==========================================

    /**
     * Initialise une nouvelle partie
     */
    init() {
        this.maxRounds = setup.rounds;
        this.players = [];

        const shuffledColors = COLORS ? shuffleArray(COLORS) : [];

        for (let i = 0; i < setup.players; i++) {
            // Get player data from the new setup flow
            const playerInfo = setup.playerData[i] || {};
            const name = playerInfo.name || `Joueur ${i + 1}`;
            const avatar = playerInfo.avatar || null;

            this.players.push({
                id: i,
                name: name,
                score: 0,
                hand: [],
                active: true,
                folded: false,
                color: shuffledColors[i % shuffledColors.length] || { bg: 'bg-blue-500', header: 'bg-header-blue', btn: 'btn-blue' },
                avatar: avatar,
                pendingReport: null
            });
        }

        getEl('total-rounds-display').innerText = this.maxRounds;

        const header = getEl('game-header');
        header.classList.remove('hidden');
        header.classList.add('flex');

        this.round = 1;
        this.letterBag = [];
        this.isFinalVotingPhase = false;
        this.pendingReview = null;
        this.isLastManStanding = false;

        this.startRound();
        this.updateUI();
    }

    /**
     * Réinitialise le jeu
     */
    resetGame() {
        this.round = 1;
        this.currentWord = '';

        const header = getEl('game-header');
        header.classList.add('hidden');
        header.classList.remove('flex');

        this.showScreen('screen-home');
        setup.init();
    }

    // ==========================================
    // GESTION DES MANCHES
    // ==========================================

    /**
     * Obtient une lettre de départ unique
     * @returns {string}
     */
    getUniqueStartLetter() {
        if (this.letterBag.length === 0) {
            this.letterBag = ALPHABET.split('');
        }
        const idx = Math.floor(Math.random() * this.letterBag.length);
        return this.letterBag.splice(idx, 1)[0];
    }

    /**
     * Démarre une nouvelle manche
     */
    startRound() {
        if (this.round === 1) {
            this.currentPlayerIndex = Math.floor(Math.random() * this.players.length);
            const bubble = getEl('spin-info-bubble');
            if (bubble) bubble.innerText = 'Tirage au sort...';
        } else {
            this.currentPlayerIndex = (this.lastPlayerIndex + 1) % this.players.length;
            const bubble = getEl('spin-info-bubble');
            if (bubble) bubble.innerText = `Tour de ${this.players[this.currentPlayerIndex].name}`;
        }

        this.currentWord = '';
        this.direction = 1;
        this.lettersToPlay = 1;
        this.lastPlayerIndex = -1;
        this.selectedCardIndex = -1;
        this.isLastManStanding = false;

        // Clear the input field
        const inputEl = getEl('letter-input');
        if (inputEl) inputEl.value = '';

        this.players.forEach(p => {
            p.folded = false;
            p.active = true;
            p.pendingReport = null; // Clear any pending reports from previous round
            this.dealCards(p);
        });

        getEl('round-display').innerText = this.round;

        const spinNum = getEl('spin-round-num');
        if (spinNum) spinNum.innerText = this.round;

        this.showScreen('screen-spin');
    }

    /**
     * Distribue les cartes à un joueur
     * @param {Object} player
     */
    dealCards(player) {
        let hand = [];
        const shuffledDeck = shuffleArray(DECK_POOL);

        for (let i = 0; i < 3; i++) {
            const typeKey = shuffledDeck[i] || DECK_POOL[Math.floor(Math.random() * DECK_POOL.length)];
            hand.push(CARD_TYPES[typeKey]);
        }

        hand.push(CARD_TYPES.FINISH);
        player.hand = hand;
    }

    // ==========================================
    // ANIMATION ROUE
    // ==========================================

    /**
     * Animation de la roue des lettres
     */
    async spinWheel() {
        const wheelText = getEl('wheel-char')?.querySelector('span');
        const btn = getEl('btn-spin');

        if (btn) {
            btn.disabled = true;
            btn.classList.add('opacity-50');
        }

        const targetChar = this.getUniqueStartLetter();

        const popScale = () => {
            if (wheelText) {
                wheelText.style.transform = 'scale(1.3)';
                setTimeout(() => wheelText.style.transform = 'scale(1)', 50);
            }
        };

        let speed = 50;
        let steps = 0;

        while (speed < 600) {
            if (wheelText) {
                wheelText.innerText = ALPHABET[Math.floor(Math.random() * 26)];
            }
            popScale();
            await wait(speed);
            steps++;
            if (steps > 10) speed *= 1.1;
        }

        if (wheelText) {
            wheelText.innerText = targetChar;
            wheelText.style.color = '#FFEB3B';
            wheelText.style.textShadow = '0 0 20px orange';
        }

        triggerConfetti();
        await wait(1500);

        if (wheelText) {
            wheelText.style.color = 'white';
            wheelText.style.textShadow = 'none';
        }

        if (btn) {
            btn.disabled = false;
            btn.classList.remove('opacity-50');
        }

        this.currentWord = targetChar;
        this.showScreen('screen-interstitial');
    }

    // ==========================================
    // GESTION DES ÉCRANS
    // ==========================================

    /**
     * Affiche un écran spécifique
     * @param {string} screenId
     */
    showScreen(screenId) {
        // Cache tous les écrans
        document.querySelectorAll('main > div').forEach(div => {
            if (div && !div.id.includes('modal')) {
                div.classList.add('hidden');
            }
        });

        const screen = getEl(screenId);
        if (screen) screen.classList.remove('hidden');

        // Logique spécifique par écran
        if (screenId === 'screen-play') {
            if (this.checkVoteRequired()) return;

            this.selectedCardIndex = -1;
            this.updateUI();

            setTimeout(() => {
                const el = getEl('letter-input');
                if (el) el.focus();
            }, 100);
        }

        if (screenId === 'screen-interstitial') {
            const p = this.players[this.currentPlayerIndex];
            const avatar = getEl('interstitial-avatar');
            const btn = getEl('btn-confirm-id');
            const nameEl = getEl('next-player-name');

            if (this.isFinalVotingPhase) {
                if (avatar) {
                    avatar.innerHTML = '<i class="fas fa-box-open"></i>';
                    avatar.className = 'w-24 h-24 rounded-full flex items-center justify-center mb-6 border-4 border-blue-400 shadow-2xl bg-slate-700 text-4xl text-white';
                }
                if (nameEl) nameEl.innerText = p.name;
                if (btn) {
                    btn.innerText = 'Voter';
                    btn.className = 'w-full max-w-xs btn-blue-primary py-5 text-xl rounded-full font-bold';
                }
                const subtitle = getEl('interstitial-subtitle');
                if (subtitle) subtitle.innerText = 'Passez le téléphone à';
                const extra = getEl('interstitial-extra');
                if (extra) extra.classList.add('hidden');
            } else if (this.isLastManStanding) {
                // Dernier joueur en lice - message spécial
                if (nameEl) nameEl.innerText = p.name;
                if (avatar) {
                    avatar.className = 'w-24 h-24 rounded-full flex items-center justify-center mb-6 border-4 border-yellow-400 shadow-2xl text-4xl font-black text-white bg-yellow-600';
                    avatar.innerHTML = '<i class="fas fa-crown"></i>';
                }
                const subtitle = getEl('interstitial-subtitle');
                if (subtitle) subtitle.innerText = '🏆 Dernier en lice !';
                const extra = getEl('interstitial-extra');
                if (extra) {
                    extra.innerText = 'Termine le mot pour gagner les points !';
                    extra.classList.remove('hidden');
                }
                if (btn) {
                    btn.className = 'w-full max-w-xs bg-yellow-500 hover:bg-yellow-400 text-slate-900 py-5 text-xl rounded-full font-bold';
                    btn.innerText = "C'est parti !";
                }
            } else {
                if (nameEl) nameEl.innerText = p.name;
                if (avatar) {
                    avatar.className = 'w-24 h-24 rounded-full flex items-center justify-center mb-6 border-4 border-blue-400 shadow-2xl text-4xl font-black text-white bg-slate-700';
                    // Use avatar icon if selected, otherwise show first letter
                    if (p.avatar) {
                        avatar.innerHTML = `<i class="fas ${p.avatar}"></i>`;
                    } else {
                        avatar.innerText = p.name.charAt(0).toUpperCase();
                    }
                }
                const subtitle = getEl('interstitial-subtitle');
                if (subtitle) subtitle.innerText = 'Passez le téléphone à';
                const extra = getEl('interstitial-extra');
                if (extra) extra.classList.add('hidden');
                if (btn) {
                    btn.className = 'w-full max-w-xs btn-blue-primary py-5 text-xl rounded-full font-bold';
                    btn.innerText = "C'est moi !";
                }
            }
        }
    }

    // ==========================================
    // MISE À JOUR UI
    // ==========================================

    /**
     * Met à jour l'interface utilisateur
     */
    updateUI() {
        const p = this.players[this.currentPlayerIndex];
        const actionBtn = getEl('btn-action-main');
        const inputEl = getEl('letter-input');
        const wordContainer = getEl('current-word-container');

        // Header - simplified dark theme
        const header = getEl('game-header');
        if (header) {
            header.className = 'shrink-0 h-20 flex items-center justify-between px-4 z-20 bg-slate-800 border-b-2 border-slate-700 shadow-lg';
        }

        // Header Avatar
        const headerAvatar = getEl('header-avatar');
        if (headerAvatar) {
            if (p.avatar) {
                headerAvatar.innerHTML = `<i class="fas ${p.avatar}"></i>`;
            } else {
                headerAvatar.innerText = p.name.charAt(0).toUpperCase();
            }
        }

        // Affichage du mot
        if (wordContainer) {
            wordContainer.innerHTML = '';
            const letters = this.currentWord.split('');

            if (letters.length === 0) {
                wordContainer.innerHTML = '<span class="text-4xl font-black text-gray-300 opacity-50">...</span>';
            } else {
                letters.forEach(l => {
                    const tile = document.createElement('div');
                    tile.className = 'letter-tile w-10 h-12 flex items-center justify-center text-2xl font-black pop-in';
                    tile.innerText = l;
                    wordContainer.appendChild(tile);
                });
            }
        }

        // Nom et score
        const hName = getEl('header-name');
        if (hName) hName.innerText = p.name;

        const hScore = getEl('header-score');
        if (hScore) hScore.innerText = `${p.score} pts`;

        // État des boutons
        const hasInput = inputEl.value.trim().length > 0;
        const isFinishSelected = this.selectedCardIndex !== -1 && p.hand[this.selectedCardIndex].id === 'FINISH';
        const isDoubleSelected = this.selectedCardIndex !== -1 && p.hand[this.selectedCardIndex].id === 'DOUBLE';

        // Ajuster maxlength selon la carte ou si dernier joueur
        if (this.isLastManStanding) {
            inputEl.maxLength = 10; // Le dernier joueur peut taper plusieurs lettres
        } else {
            inputEl.maxLength = isDoubleSelected ? 2 : 1;
        }

        if (hasInput) {
            inputEl.disabled = false;
            inputEl.classList.remove('bg-slate-200');

            if (isFinishSelected || this.isLastManStanding) {
                actionBtn.innerHTML = 'Poser & Finir';
            } else {
                actionBtn.innerHTML = 'Ajouter la lettre';
            }
            actionBtn.className = 'flex-1 bg-slate-700 hover:bg-slate-600 text-white text-lg font-bold rounded-2xl transition';
            actionBtn.disabled = false;
            actionBtn.classList.remove('opacity-50', 'cursor-not-allowed');
        } else {
            inputEl.disabled = false;
            inputEl.classList.remove('bg-slate-200');
            inputEl.placeholder = isDoubleSelected ? '??' : '?';

            if (isFinishSelected) {
                actionBtn.innerHTML = 'Finir';
            } else if (this.isLastManStanding) {
                actionBtn.innerHTML = 'Finir le mot';
            } else if (this.round === 1 && this.currentWord.length === 1) {
                actionBtn.innerHTML = 'Ajouter la lettre';
            } else {
                actionBtn.innerHTML = 'Passer';
            }
            actionBtn.className = 'flex-1 bg-slate-700 hover:bg-slate-600 text-white text-lg font-bold rounded-2xl transition';
            actionBtn.disabled = false;
            actionBtn.classList.remove('opacity-50', 'cursor-not-allowed');
        }

        // Affichage des cartes
        const handDiv = getEl('player-hand');
        if (handDiv) {
            handDiv.innerHTML = '';

            p.hand.forEach((card, idx) => {
                const btn = document.createElement('button');
                let classes = `flex-shrink-0 w-20 h-24 rounded-xl p-2 flex flex-col justify-between text-white relative btn-candy ${card.color}`;

                if (this.selectedCardIndex === idx) {
                    classes += ' card-selected';
                }

                btn.className = classes;
                btn.innerHTML = `
                    <i class="fas ${card.icon} text-2xl self-center mt-2 drop-shadow-md"></i>
                    <div class="text-xs font-black leading-tight text-center mb-1">${card.short}</div>
                `;
                btn.onclick = () => this.toggleCardSelection(idx);

                handDiv.appendChild(btn);
            });
        }

        // Live ranking display
        const rankingDiv = getEl('live-ranking');
        if (rankingDiv) {
            rankingDiv.innerHTML = '';

            // Sort players by score descending
            const sortedPlayers = [...this.players].sort((a, b) => b.score - a.score);

            sortedPlayers.forEach((player, idx) => {
                const isCurrentPlayer = player.id === p.id;
                const badge = document.createElement('div');
                badge.className = `flex items-center justify-between px-2 py-2 rounded-lg font-bold text-sm ${isCurrentPlayer
                    ? 'bg-blue-600/50 text-white border border-blue-400'
                    : 'bg-slate-700 text-slate-200'
                    }`;

                const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                badge.innerHTML = `
                    <span>${medal} ${player.name}</span>
                    <span class="font-black">${player.score}</span>
                `;
                rankingDiv.appendChild(badge);
            });
        }
    }

    // ==========================================
    // GESTION DES CARTES
    // ==========================================

    /**
     * Toggle la sélection d'une carte
     * @param {number} idx
     */
    toggleCardSelection(idx) {
        const p = this.players[this.currentPlayerIndex];
        const card = p.hand[idx];

        if (card.id === 'BOMB') {
            this.openBomb();
            return;
        }

        if (this.selectedCardIndex === idx) {
            this.selectedCardIndex = -1;
        } else {
            this.selectedCardIndex = idx;
        }

        this.updateUI();
    }

    // ==========================================
    // ACTIONS PRINCIPALES
    // ==========================================

    /**
     * Gère l'action principale (poser lettre, passer, finir)
     */
    handleMainAction() {
        const inputEl = getEl('letter-input');
        const val = inputEl.value.trim().toUpperCase();
        const p = this.players[this.currentPlayerIndex];

        // Vol de victoire (finir sans lettre avec carte FINISH)
        if (this.selectedCardIndex !== -1 && p.hand[this.selectedCardIndex].id === 'FINISH' && val.length === 0) {
            p.hand.splice(this.selectedCardIndex, 1);
            this.initiateReview(this.currentWord, this.currentPlayerIndex);
            return;
        }

        // Dernier joueur en lice - finir le mot sans carte FIN
        if (this.isLastManStanding && val.length === 0) {
            this.initiateReview(this.currentWord, this.currentPlayerIndex);
            return;
        }

        // Passer son tour
        if (val.length === 0) {
            if (this.round === 1 && this.currentWord.length === 1) {
                inputEl.focus();
                return;
            }
            this.applyPenaltyDraw();
            return;
        }

        // Vérification du Double
        const isDoubleSelected = this.selectedCardIndex !== -1 && p.hand[this.selectedCardIndex].id === 'DOUBLE';

        // Validation des lettres
        if (this.isLastManStanding) {
            // Le dernier joueur peut taper plusieurs lettres
            if (!val.match(/^[A-Z]+$/)) {
                showToast('Lettres A-Z requises', 'error');
                return;
            }
        } else if (isDoubleSelected) {
            if (!val.match(/^[A-Z]{2}$/)) {
                showToast('2 lettres A-Z requises', 'error');
                return;
            }
        } else {
            if (!val.match(/^[A-Z]$/)) {
                showToast('Lettre A-Z requise', 'error');
                return;
            }
        }

        // Finir le mot
        let isFinishingMove = false;
        if (this.selectedCardIndex !== -1 && p.hand[this.selectedCardIndex].id === 'FINISH') {
            isFinishingMove = true;
            p.hand.splice(this.selectedCardIndex, 1);
        }

        // Appliquer les effets des cartes
        if (!isFinishingMove && this.selectedCardIndex !== -1) {
            const card = p.hand[this.selectedCardIndex];

            if (card.id === 'DOUBLE') {
                this.currentWord += val;
            } else if (card.id === 'REMOVE') {
                if (this.currentWord.length > 0) {
                    this.currentWord = this.currentWord.slice(0, -1);
                }
                this.currentWord += val;
            } else if (card.id === 'REVERSE') {
                this.direction *= -1;
                this.currentWord += val;
            } else if (card.id === 'SKIP') {
                this.currentWord += val;
            }

            p.hand.splice(this.selectedCardIndex, 1);

            if (card.id === 'SKIP') {
                this.lastPlayerIndex = this.currentPlayerIndex;
                this.nextTurn(1);
                return;
            }
        } else {
            this.currentWord += val;
        }

        this.lastPlayerIndex = this.currentPlayerIndex;

        if (isFinishingMove || this.isLastManStanding) {
            this.initiateReview(this.currentWord, this.currentPlayerIndex);
        } else {
            this.nextTurn();
        }
    }

    /**
     * Le joueur se couche et ne joue plus pour cette manche
     */
    applyPenaltyDraw() {
        const p = this.players[this.currentPlayerIndex];
        this.selectedCardIndex = -1;

        // Le joueur se couche pour cette manche
        p.folded = true;

        showToast(`${p.name} se couche !`, 'info');

        this.nextTurn();
    }

    /**
     * Gère la saisie dans l'input
     */
    handleInput() {
        this.updateUI();
    }

    /**
     * Passe au tour suivant
     * @param {number} skipCount - Nombre de joueurs à sauter
     */
    nextTurn(skipCount = 0) {
        let attempts = 0;
        let nextIdx = this.currentPlayerIndex;
        const numPlayers = this.players.length;

        do {
            nextIdx = (nextIdx + this.direction + numPlayers) % numPlayers;
            attempts++;
        } while ((this.players[nextIdx].folded || skipCount-- > 0) && attempts < 10);

        this.currentPlayerIndex = nextIdx;
        this.lettersToPlay = 1;
        this.selectedCardIndex = -1;
        getEl('letter-input').value = '';

        const active = this.players.filter(p => !p.folded);

        if (active.length <= 1) {
            // Dernier joueur en lice - il peut continuer à jouer et finir le mot sans carte FIN
            this.isLastManStanding = true;
            this.lastPlayerIndex = this.players.findIndex(p => p === active[0]);
            this.showScreen('screen-interstitial');
        } else {
            this.isLastManStanding = false;
            this.showScreen('screen-interstitial');
        }
    }

    // ==========================================
    // CARTE BOMBE
    // ==========================================

    /**
     * Ouvre le modal de la bombe
     */
    openBomb() {
        getEl('bomb-modal').classList.remove('hidden');
        getEl('bomb-source-word').innerText = this.currentWord;
        getEl('bomb-input').value = '';
        getEl('bomb-error').innerText = '';
        getEl('bomb-input').focus();
    }

    /**
     * Confirme l'action de la bombe
     */
    confirmBomb() {
        const oldW = this.currentWord;
        const newW = getEl('bomb-input').value.toUpperCase().trim();

        const sortLetters = w => w.split('').sort().join('');

        if (sortLetters(oldW) !== sortLetters(newW)) {
            getEl('bomb-error').innerText = 'Lettres incorrectes !';
            return;
        }

        if (oldW === newW) {
            getEl('bomb-error').innerText = 'Même mot interdit !';
            return;
        }

        this.currentWord = newW;
        this.lastPlayerIndex = this.currentPlayerIndex;

        const p = this.players[this.currentPlayerIndex];
        if (this.selectedCardIndex !== -1) {
            p.hand.splice(this.selectedCardIndex, 1);
        }

        getEl('bomb-modal').classList.add('hidden');
        this.nextTurn();
    }

    // ==========================================
    // SYSTÈME DE VOTE
    // ==========================================

    /**
     * Affiche le rapport de validation
     * @param {Object} report
     */
    showReport(report) {
        getEl('modal-report').classList.remove('hidden');
        getEl('report-word').innerText = report.word;

        const statusEl = getEl('report-status');
        const header = getEl('report-header-bar');

        if (report.passed) {
            statusEl.innerText = `VALIDÉ (+${report.points})`;
            statusEl.className = 'text-xl font-bold mb-6 px-4 py-2 rounded-lg inline-block bg-green-100 text-green-600';
            header.className = 'absolute top-0 left-0 w-full h-4 bg-green-500';
            triggerConfetti();
        } else {
            statusEl.innerText = `REFUSÉ (-${report.points})`;
            statusEl.className = 'text-xl font-bold mb-6 px-4 py-2 rounded-lg inline-block bg-red-100 text-red-600';
            header.className = 'absolute top-0 left-0 w-full h-4 bg-red-500';
        }

        const list = getEl('report-list');
        list.innerHTML = '';

        report.details.forEach(d => {
            const row = document.createElement('div');
            row.className = 'flex justify-between items-center';

            const icon = d.vote
                ? '<i class="fas fa-check text-green-500"></i>'
                : '<i class="fas fa-times text-red-500"></i>';

            const name = d.anon
                ? '<span class="text-gray-400 italic"><i class="fas fa-user-secret mr-1"></i>Anonyme</span>'
                : `<span class="font-bold text-gray-600">${d.name}</span>`;

            row.innerHTML = `${name} <span>${icon}</span>`;
            list.appendChild(row);
        });
    }

    /**
     * Ferme le rapport
     */
    closeReport() {
        getEl('modal-report').classList.add('hidden');
        this.players[this.currentPlayerIndex].pendingReport = null;
        this.showScreen('screen-play');
    }

    /**
     * Vérifie si un vote est requis
     * @returns {boolean}
     */
    checkVoteRequired() {
        if (!this.pendingReview) return false;

        const pid = this.players[this.currentPlayerIndex].id;

        if (this.pendingReview.authorIndex === pid) return false;
        if (this.pendingReview.votes.hasOwnProperty(pid)) return false;

        getEl('modal-vote-interim').classList.remove('hidden');
        getEl('interim-word').innerText = this.pendingReview.word;

        const author = this.players[this.pendingReview.authorIndex];
        getEl('interim-author').innerText = author ? author.name : 'Personne';

        // Dictionary verification
        this.checkDictionary(this.pendingReview.word);

        return true;
    }

    /**
     * Vérifie un mot dans le dictionnaire français
     * @param {string} word
     */
    async checkDictionary(word) {
        const iconEl = getEl('dict-icon');
        const textEl = getEl('dict-text');
        const containerEl = getEl('dict-check-result');

        // Reset to loading state
        if (iconEl) iconEl.className = 'fas fa-spinner fa-spin text-slate-400';
        if (textEl) {
            textEl.innerText = 'Vérification...';
            textEl.className = 'text-sm font-bold text-slate-400';
        }
        if (containerEl) containerEl.className = 'mb-4 p-3 rounded-xl bg-slate-800 border border-slate-600';

        try {
            const result = await checkFrenchWord(word);

            if (result.exists === true) {
                if (iconEl) iconEl.className = 'fas fa-check-circle text-green-400';
                if (textEl) {
                    textEl.innerText = '✓ Trouvé dans le dico';
                    textEl.className = 'text-sm font-bold text-green-400';
                }
                if (containerEl) containerEl.className = 'mb-4 p-3 rounded-xl bg-green-900/30 border border-green-600';
            } else if (result.exists === false) {
                if (iconEl) iconEl.className = 'fas fa-question-circle text-yellow-400';
                if (textEl) {
                    textEl.innerText = '? Non trouvé';
                    textEl.className = 'text-sm font-bold text-yellow-400';
                }
                if (containerEl) containerEl.className = 'mb-4 p-3 rounded-xl bg-yellow-900/30 border border-yellow-600';
            } else {
                // Couldn't verify
                if (iconEl) iconEl.className = 'fas fa-minus-circle text-slate-400';
                if (textEl) {
                    textEl.innerText = 'Vérification indisponible';
                    textEl.className = 'text-sm font-bold text-slate-400';
                }
            }
        } catch (error) {
            console.error('Dictionary check error:', error);
            if (iconEl) iconEl.className = 'fas fa-minus-circle text-slate-400';
            if (textEl) {
                textEl.innerText = 'Erreur de vérification';
                textEl.className = 'text-sm font-bold text-slate-400';
            }
        }
    }

    /**
     * Enregistre un vote et finalise immédiatement
     * @param {boolean} voteVal - true pour OUI, false pour NON
     */
    castInterimVote(voteVal) {
        if (!this.pendingReview) return;

        getEl('modal-vote-interim').classList.add('hidden');

        // Apply points based on vote
        const pts = this.pendingReview.word.length;
        const author = this.players[this.pendingReview.authorIndex];

        if (author) {
            if (voteVal) {
                author.score += pts;
                showToast(`${author.name} gagne ${pts} points !`, 'success');
            } else {
                author.score -= pts;
                showToast(`${author.name} perd ${pts} points !`, 'error');
            }
        }

        this.pendingReview = null;
        this.updateUI();

        // Proceed to next round
        this.proceedToNextRound();
    }

    /**
     * Finalise la revue du mot
     */
    finalizeReview() {
        if (!this.pendingReview) return;

        let yesVotes = 0;
        let details = [];

        for (const [pid, data] of Object.entries(this.pendingReview.votes)) {
            if (data.val) yesVotes++;
            const voter = this.players.find(p => p.id == pid);
            details.push({ name: voter.name, vote: data.val, anon: data.anon });
        }

        const passed = yesVotes >= (this.players.length - 1) / 2;
        const pts = this.pendingReview.word.length;
        const author = this.players[this.pendingReview.authorIndex];

        if (author) {
            if (passed) {
                author.score += pts;
            } else {
                author.score -= pts;
            }
            author.pendingReport = {
                word: this.pendingReview.word,
                passed: passed,
                points: pts,
                details: details
            };
        }

        this.pendingReview = null;
        this.updateUI();
    }

    /**
     * Initie la revue d'un mot
     * @param {string} word
     * @param {number} authorIdx
     */
    initiateReview(word, authorIdx) {
        this.pendingReview = { word: word, authorIndex: authorIdx, votes: {} };
        this.lastPlayerIndex = authorIdx;

        // Start voting phase - go through all other players to vote
        this.startVotingPhase();
    }

    /**
     * Démarre la phase de vote pour le mot en cours
     */
    startVotingPhase() {
        // Find first voter (not the author)
        this.currentPlayerIndex = -1;

        for (let i = 0; i < this.players.length; i++) {
            if (i !== this.pendingReview.authorIndex) {
                this.currentPlayerIndex = i;
                break;
            }
        }

        if (this.currentPlayerIndex === -1) {
            // No voters, finalize immediately
            this.finalizeReview();
            this.proceedToNextRound();
        } else {
            // Show vote modal directly
            this.checkVoteRequired();
        }
    }

    /**
     * Passe au prochain votant ou finalise
     */
    nextVoter() {
        // Find next player who hasn't voted yet
        let foundNext = false;

        for (let i = 0; i < this.players.length; i++) {
            const idx = (this.currentPlayerIndex + 1 + i) % this.players.length;
            const pid = this.players[idx].id;

            if (idx !== this.pendingReview.authorIndex && !this.pendingReview.votes.hasOwnProperty(pid)) {
                this.currentPlayerIndex = idx;
                foundNext = true;
                break;
            }
        }

        if (!foundNext) {
            // All votes collected - finalize and proceed to next round
            this.finalizeReview();
            this.proceedToNextRound();
        } else {
            // Show vote modal directly for next voter
            this.checkVoteRequired();
        }
    }

    /**
     * Passe à la manche suivante après le vote
     */
    proceedToNextRound() {
        if (this.round >= this.maxRounds) {
            // Game ended
            this.endGame();
        } else {
            // Next round
            this.round++;
            this.startRound();
        }
    }

    /**
     * Démarre la phase de vote finale
     */
    startFinalVotingPhase() {
        this.isFinalVotingPhase = true;
        this.currentPlayerIndex = -1;
        this.nextFinalVote();
    }

    /**
     * Passe au vote final suivant
     */
    nextFinalVote() {
        let next = -1;

        for (let i = 1; i <= this.players.length; i++) {
            const idx = (this.currentPlayerIndex + i) % this.players.length;
            const pid = this.players[idx].id;

            if (pid !== this.pendingReview.authorIndex && !this.pendingReview.votes.hasOwnProperty(pid)) {
                next = idx;
                break;
            }
        }

        if (next === -1) {
            this.finalizeReview();
            this.endGame();
        } else {
            this.currentPlayerIndex = next;
            this.showScreen('screen-interstitial');
        }
    }

    /**
     * Confirme l'identité du joueur
     */
    confirmIdentity() {
        // Check if there's a pending review that needs voting
        if (this.pendingReview) {
            // Check if this player needs to vote
            if (this.checkVoteRequired()) {
                return; // Vote modal is shown, wait for vote
            }
        }

        // No vote needed, show play screen
        this.showScreen('screen-play');
    }

    // ==========================================
    // FIN DE PARTIE
    // ==========================================

    /**
     * Termine la partie
     */
    endGame() {
        this.showScreen('screen-end');

        const sorted = [...this.players].sort((a, b) => b.score - a.score);

        triggerConfetti();

        getEl('final-ranking').innerHTML = sorted.map((p, i) => `
            <div class="flex justify-between items-center bg-slate-800 p-4 rounded-2xl border border-slate-700 mb-2">
                <div class="flex items-center">
                    <span class="text-3xl font-black w-12 text-gray-300">#${i + 1}</span>
                    <div class="w-10 h-10 rounded-full ${p.color.bg} flex items-center justify-center text-sm font-bold mr-3 text-white border-2 border-white shadow">${p.name.charAt(0)}</div>
                    <span class="font-bold text-xl text-gray-600">${p.name}</span>
                </div>
                <span class="text-purple-500 font-black text-2xl">${p.score}</span>
            </div>
        `).join('');
    }

    // ==========================================
    // MODALS
    // ==========================================

    openRules() {
        getEl('modal-rules').classList.remove('hidden');
    }

    closeRules() {
        getEl('modal-rules').classList.add('hidden');
    }
}

// Instance globale du jeu
const game = new Game();

// Initialisation au chargement
document.addEventListener('DOMContentLoaded', () => {
    setup.init();
});
