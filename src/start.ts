/// <reference path="types.ts" />
/// <reference path="utils.ts" />
/// <reference path="math-util.ts" />
/// <reference path="sfx.ts" />
/// <reference path="html.ts" />
/// <reference path="resources.ts" />
/// <reference path="game.ts" />

// Responsive 16:9 viewport fit (zero scrollbars on desktop and mobile)
const fitViewport = () => {
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    if (onPhone()) {
        const turned = boardTurned();
        // Room for the texts above and the buttons below. Upright, the ends of the board reach into it
        const top = turned ? 44 : 24;
        const bottom = turned ? 14 : 56;
        const free = vh - top - bottom;
        const boardScale = turned ? Math.min(vw / 720, free / 1280) : Math.min(vw / 1280, free / 720);
        gameElement.style.transform = '';
        gameElement.style.setProperty('--board-scale', boardScale.toFixed(4));
        gameElement.style.setProperty('--board-turn', turned ? '-90deg' : '0deg');
        gameElement.style.setProperty('--board-y', `${(top + free / 2).toFixed(1)}px`);
        return;
    }
    const scale = Math.min(vw / 1280, vh / 720);
    gameElement.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(4)})`;
};
fitViewport();
window.addEventListener('resize', fitViewport);
window.addEventListener('orientationchange', fitViewport);
phoneQuery.addEventListener && phoneQuery.addEventListener('change', fitViewport);

// Arcade score tracker & OWA leaderboard reporting (never auto-posts restored saves)
const RewireScore = (() => {
    const levelBest: number[] = [];
    let lastPosted = 0;

    const total = (): number => {
        let sum = 0;
        for (let i = 0; i < levelBest.length; i++) {
            sum += levelBest[i] || 0;
        }
        return sum;
    };

    const render = () => {
        if (scoreInfo) {
            scoreInfo.innerHTML = 'SCORE ' + String(total()).padStart(5, '0');
        }
    };

    const post = (checkpoint: boolean) => {
        const val = total();
        if (val <= 0) return;
        if (checkpoint && val <= lastPosted) return;
        lastPosted = Math.max(lastPosted, val);
        const owa = (window as any).OWA;
        if (owa && typeof owa.score === 'function') {
            owa.score(val, checkpoint ? {unit: 'pts', checkpoint: true} : {unit: 'pts'});
        }
    };

    return {
        reset() {
            levelBest.length = 0;
            lastPosted = 0;
            render();
        },
        recordNodes(levelIdx: number, powered: number) {
            if (powered <= 0) return;
            const nodePts = powered * 30;
            if ((levelBest[levelIdx] || 0) < nodePts) {
                levelBest[levelIdx] = nodePts;
                render();
                post(true);
            }
        },
        recordClear(levelIdx: number, elapsedSec: number, isFinal: boolean): number {
            const base = 200 + levelIdx * 75;
            const speedBonus = Math.max(0, Math.round(150 - elapsedSec * 4));
            const earned = base + speedBonus;
            if ((levelBest[levelIdx] || 0) < earned) {
                levelBest[levelIdx] = earned;
            }
            render();
            post(!isFinal);
            return earned;
        },
        total
    };
})();

const syncMuteLabel = () => {
    if (muteBtn) {
        muteBtn.innerHTML = RewireSFX.isMuted() ? 'SFX: OFF' : 'SFX: ON';
    }
};
if (muteBtn) {
    muteBtn.onclick = () => {
        RewireSFX.toggleMute();
        syncMuteLabel();
    };
}

let activeKeyHandler: ((e: KeyboardEvent) => void) | null = null;
window.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
    }
    if (e.repeat) return;
    if (e.key === 'm' || e.key === 'M') {
        RewireSFX.toggleMute();
        syncMuteLabel();
        return;
    }
    if (activeKeyHandler) {
        activeKeyHandler(e);
    }
});

const startGame = (parent: HTMLElement, resources: Resources, startLevel: number) => {
    const game = createGame();
    let currentLevel = startLevel;
    let maxUnlocked = Math.max(startLevel, loadLevel());
    let paused = false;

    const showEndScreen = (earned: number) => {
        nextMsg.innerHTML = 'SYSTEM ONLINE!';
        if (nextSub) nextSub.innerHTML = `ALL 16 LEVELS CLEARED · TOTAL SCORE ${RewireScore.total()} (+${earned})`;
        nextBtn.innerHTML = 'PLAY AGAIN';
        const restartAll = () => {
            nextBtn.onclick = null;
            activeKeyHandler = null;
            saveLevel(0);
            RewireScore.reset();
            hideElement([levelDoneElement], () => {
                currentLevel = 0;
                startNextLevel();
            });
        };
        showElement(levelDoneElement, () => {
            nextBtn.onclick = restartAll;
            activeKeyHandler = (e) => {
                if (e.key === ' ' || e.key === 'Enter') restartAll();
            };
        });
        saveLevel(0);
    };

    const startNextLevel = () => {
        const levelStartedAt = performance.now();
        paused = false;
        if (pauseModal) pauseModal.style.visibility = 'hidden';

        let tutorial: HTMLElement | null = null;
        if (currentLevel == 0) {
            tutorial = resources.tutorial1;
            gameElement.appendChild(tutorial);
            showElement(tutorial);
        } else if (currentLevel == 2) {
            tutorial = resources.tutorial2;
            gameElement.appendChild(tutorial);
            showElement(tutorial);
        }

        const totalLevels = gameData.levels.length;
        const level = game.createLevel(
            gameData.levels[currentLevel],
            resources,
            () => {
                if (tutorial) {
                    const t = tutorial;
                    tutorial = null;
                    hideElement(t, () => removeElement(t));
                }
                const elapsedSec = (performance.now() - levelStartedAt) / 1000;
                const isFinal = currentLevel >= totalLevels - 1;
                const earned = RewireScore.recordClear(currentLevel, elapsedSec, isFinal);
                hideElement([resetElement, muteBtn]);

                if (!isFinal) {
                    currentLevel++;
                    maxUnlocked = Math.max(maxUnlocked, currentLevel);
                    saveLevel(maxUnlocked);
                    nextMsg.innerHTML = `LEVEL ${currentLevel} COMPLETE!`;
                    if (nextSub) nextSub.innerHTML = `+${earned} PTS · TOTAL ${RewireScore.total()}${onPhone() ? '' : ' · SPACE OR CLICK'}`;
                    nextBtn.innerHTML = 'NEXT LEVEL';

                    const goNext = () => {
                        nextBtn.onclick = null;
                        activeKeyHandler = null;
                        hideElement([levelDoneElement, level.canvas, levelInfo, scoreInfo, nodeInfo], () => {
                            removeElement(level.canvas);
                            startNextLevel();
                        });
                    };
                    showElement([levelDoneElement], () => {
                        nextBtn.onclick = goNext;
                        activeKeyHandler = (e) => {
                            if (e.key === ' ' || e.key === 'Enter') goNext();
                        };
                    });
                } else {
                    hideElement([level.canvas, levelInfo, scoreInfo, nodeInfo], () => {
                        removeElement(level.canvas);
                        showEndScreen(earned);
                    });
                }
            },
            (powered) => {
                RewireScore.recordNodes(currentLevel, powered);
            }
        );

        parent.appendChild(level.canvas);
        levelInfo.innerHTML = `LEVEL ${currentLevel + 1} / ${totalLevels}`;
        if (scoreInfo) scoreInfo.innerHTML = 'SCORE ' + String(RewireScore.total()).padStart(5, '0');
        syncMuteLabel();
        showElement([level.canvas, resetElement, muteBtn, levelInfo, scoreInfo, nodeInfo]);

        const switchToLevel = (targetIdx: number) => {
            if (tutorial) {
                const t = tutorial;
                tutorial = null;
                hideElement(t, () => removeElement(t));
            }
            paused = false;
            level.setPaused(false);
            if (pauseModal) pauseModal.style.visibility = 'hidden';
            resetBtn.onclick = levelsBtn.onclick = resumeBtn.onclick = null;
            activeKeyHandler = null;
            currentLevel = targetIdx;
            hideElement([level.canvas, resetElement, muteBtn, levelInfo, scoreInfo, nodeInfo], () => {
                level.shutdown();
                removeElement(level.canvas);
                startNextLevel();
            });
        };

        const togglePauseModal = () => {
            paused = !paused;
            level.setPaused(paused);
            if (!pauseModal) return;
            if (paused) {
                if (levelGrid) {
                    levelGrid.innerHTML = '';
                    for (let i = 0; i < totalLevels; i++) {
                        const btn = document.createElement('button');
                        btn.type = 'button';
                        btn.className = 'lvl-btn' + (i === currentLevel ? ' current' : '') + (i > maxUnlocked ? ' locked' : '');
                        btn.textContent = String(i + 1);
                        if (i <= maxUnlocked) {
                            const idx = i;
                            btn.onclick = () => switchToLevel(idx);
                        }
                        levelGrid.appendChild(btn);
                    }
                }
                showElement(pauseModal);
            } else {
                hideElement(pauseModal);
            }
        };

        resetBtn.onclick = () => switchToLevel(currentLevel);
        if (levelsBtn) levelsBtn.onclick = togglePauseModal;
        if (resumeBtn) resumeBtn.onclick = togglePauseModal;

        activeKeyHandler = (e) => {
            if (e.key === 'Escape') {
                togglePauseModal();
            } else if ((e.key === 'r' || e.key === 'R') && !paused) {
                switchToLevel(currentLevel);
            } else if ((e.key === ' ' || e.key === 'Enter') && paused) {
                togglePauseModal();
            }
        };
    };

    startNextLevel();
};

const prepareGame = () => {
    const [loadingBar, context] = createCanvas(200, 7);
    loadingBar.id = 'loadingbar';
    loadingElement.appendChild(loadingBar);
    showElement(loadingBar);
    context.strokeStyle = '#6c7c8f';
    context.fillStyle = '#4f9dff';
    context.lineWidth = 1;

    context.strokeRect(0.5, 0.5, 199, 5);
    generateResources(p => {
        context.fillRect(1, 1, Math.round(198 / 100 * p), 4);
    }, (resources) => {
        const owa = (window as any).OWA;
        if (owa && typeof owa.ready === 'function') owa.ready();

        hideElement(loadingBar, () => {
            showElement([menuElement, descriptionElement]);

            const savedLevel = loadLevel();
            continueBtn.style.display = savedLevel > 0 ? 'block' : 'none';

            const hideUIandStartGame = (startLevel: number) => {
                RewireSFX.unlock();
                startBtn.onclick = continueBtn.onclick = null;
                activeKeyHandler = null;
                hideElement([titleElement, menuElement, descriptionElement], () => {
                    startGame(contentElement, resources, startLevel);
                });
            };
            startBtn.onclick = () => {
                saveLevel(0);
                RewireScore.reset();
                hideUIandStartGame(0);
            };
            continueBtn.onclick = () => {
                RewireScore.reset();
                hideUIandStartGame(savedLevel);
            };

            activeKeyHandler = (e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                    if (savedLevel > 0) {
                        RewireScore.reset();
                        hideUIandStartGame(savedLevel);
                    } else {
                        saveLevel(0);
                        RewireScore.reset();
                        hideUIandStartGame(0);
                    }
                }
            };
        });
    });
};

showElement(titleElement, prepareGame);
