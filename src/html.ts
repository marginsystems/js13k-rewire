const elementById = (id: any) => document.getElementById(id);

const titleElement = elementById('title') as HTMLElement;
const gameElement = elementById('game') as HTMLElement;
const loadingElement = elementById('loading') as HTMLElement;
const menuElement = elementById('menu') as HTMLElement;
const levelDoneElement = elementById('levelDone') as HTMLElement;
const nextMsg = elementById('nextMsg') as HTMLElement;
const nextSub = elementById('nextSub') as HTMLElement;
const nextBtn = elementById('nextBtn') as HTMLElement;
const startBtn = elementById('startBtn') as HTMLElement;
const continueBtn = elementById('continueBtn') as HTMLElement;
const contentElement = elementById('content') as HTMLElement;
const resetElement = elementById('reset') as HTMLElement;
const resetBtn = elementById('resetBtn') as HTMLElement;
const levelsBtn = elementById('levelsBtn') as HTMLElement;
const muteBtn = elementById('muteBtn') as HTMLElement;
const levelInfo = elementById('levelInfo') as HTMLElement;
const scoreInfo = elementById('scoreInfo') as HTMLElement;
const nodeInfo = elementById('nodeInfo') as HTMLElement;
const descriptionElement = elementById('description') as HTMLElement;
const pauseModal = elementById('pauseModal') as HTMLElement;
const levelGrid = elementById('levelGrid') as HTMLElement;
const resumeBtn = elementById('resumeBtn') as HTMLElement;

const skipBtn = elementById('skipBtn') as HTMLElement;
const backBtn = elementById('backBtn') as HTMLElement;

// The phone layout hangs on one media query, on its style tag in index.html. A computer never matches it.
const phoneQuery = window.matchMedia((elementById('phoneCss') as HTMLStyleElement).media);
const onPhone = () => phoneQuery.matches;
// Held upright, the board stands on its short side: the cable starts at the bottom, the socket is at the top
const boardTurned = () => onPhone() && window.innerHeight > window.innerWidth;

const saveLevel = (level: number) => {
    try {
        localStorage.setItem('level', '' + level);
    } catch (e) {}
};

const loadLevel = (): number => {
    try {
        return parseInt(localStorage.getItem('level')!) || 0;
    } catch (e) {
        return 0;
    }
};

const removeElement = (element: HTMLElement) => {
    if (element && element.parentNode) {
        element.parentNode.removeChild(element);
    }
};

const fadeTime = 0.28;

const showElement = (element: HTMLElement | HTMLElement[], onComplete?: () => void) => {
    const elements = Array.isArray(element) ? element : [element];
    elements.forEach(e => {
        if (!e) return;
        e.style.visibility = 'visible';
        e.style.opacity = '0';
    });
    tween(0, 1, fadeTime,
        (t) => {
            elements.forEach(e => {
                if (e) e.style.opacity = t.toString();
            });
        },
        () => {
            onComplete && onComplete();
        }
    );
};

const hideElement = (element: HTMLElement | HTMLElement[], onComplete?: () => void) => {
    const elements = Array.isArray(element) ? element : [element];
    tween(1, 0, fadeTime,
        (t) => {
            elements.forEach(e => {
                if (e) e.style.opacity = t.toString();
            });
        },
        () => {
            elements.forEach(e => {
                if (e) e.style.visibility = 'hidden';
            });
            onComplete && onComplete();
        }
    );
};
