type Mouse = { pos: Vec2, leftDown: boolean; }
type InputCallback = (() => void) | undefined;
type InputCallbacks = {
    mouseOver?: InputCallback;
    mouseOut?: InputCallback;
    mouseDown?: InputCallback;
    mouseUp?: InputCallback;
    mouseDownUpdate?: InputCallback;
}

interface InputControl {
    mousePos: Vec2;
    isMouseDown: () => boolean;

    targets: [MouseDragEntity, InputCallbacks][];

    shutdown(): void;

    update(): void;

    dragControl(target: MouseDragEntity, callbacks: InputCallbacks): void;
}

const createInputControl = (canvas: Canvas): InputControl => {
    let mouseDown: boolean = false;
    const mousePos: Vec2 = {x: 0, y: 0};

    const mouseOverTargets: [MouseDragEntity, InputCallbacks][] = [];
    const mouseOutTargets: [MouseDragEntity, InputCallbacks][] = [];
    const mouseDownTargets: [MouseDragEntity, InputCallbacks][] = [];

    // On a phone the plug slides out from under the thumb while it is dragged, so it stays in sight
    const THUMB = 38;
    let touchFrom: Vec2 | null = null;
    let lift = 0;

    const updateCoords = (e: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        if (touchFrom) {
            lift = Math.max(lift, Math.min(THUMB, distV(touchFrom, {x: e.clientX, y: e.clientY})));
        }
        if (boardTurned()) {
            mousePos.x = (rect.bottom - e.clientY + lift) * canvas.width / Math.max(1, rect.height);
            mousePos.y = (e.clientX - rect.left) * canvas.height / Math.max(1, rect.width);
            return;
        }
        const scaleX = canvas.width / Math.max(1, rect.width);
        const scaleY = canvas.height / Math.max(1, rect.height);
        mousePos.x = (e.clientX - rect.left) * scaleX;
        mousePos.y = (e.clientY - lift - rect.top) * scaleY;
    };

    const syncHoverTargets = (extraPad = 0) => {
        for (let i = mouseOutTargets.length - 1; i >= 0; --i) {
            const watch = mouseOutTargets[i];
            const callbacks = watch[1];
            if (distV(mousePos, watch[0].pos) <= watch[0].mouseDrag.size + extraPad) {
                callbacks.mouseOver && callbacks.mouseOver();
                mouseOutTargets.splice(i, 1);
                mouseOverTargets.push(watch);
            }
        }
        for (let i = mouseOverTargets.length - 1; i >= 0; --i) {
            const watch = mouseOverTargets[i];
            const callbacks = watch[1];
            if (distV(mousePos, watch[0].pos) > watch[0].mouseDrag.size + extraPad) {
                callbacks.mouseOut && callbacks.mouseOut();
                mouseOverTargets.splice(i, 1);
                mouseOutTargets.push(watch);
            }
        }
    };

    const pointerMoveListener = (e: PointerEvent) => {
        updateCoords(e);
        if (mouseDown) {
            e.preventDefault();
        }
    };

    const pointerDownListener = (e: PointerEvent) => {
        if (e.target !== canvas) return;
        RewireSFX.unlock();
        touchFrom = null;
        lift = 0;
        updateCoords(e);
        let extraPad = e.pointerType === 'touch' ? 24 : 8;
        if (onPhone()) {
            // A touch counts within 28 px of the middle of the plug, however small the board is drawn.
            // 32 is the radius of the plug itself, which syncHoverTargets adds
            const rect = canvas.getBoundingClientRect();
            extraPad = Math.max(extraPad, 28 * canvas.width / Math.max(1, rect.width, rect.height) - 32);
            if (e.pointerType !== 'mouse') touchFrom = {x: e.clientX, y: e.clientY};
        }
        syncHoverTargets(extraPad);
        mouseDown = true;
        mouseOverTargets.forEach(watch => {
            const mouseDownCallback = watch[1].mouseDown;
            mouseDownCallback && mouseDownCallback();
            mouseDownTargets.push(watch);
        });
        if (mouseDownTargets.length > 0) {
            RewireSFX.grab();
        }
        e.preventDefault();
    };

    const pointerUpListener = () => {
        if (mouseDownTargets.length > 0) {
            RewireSFX.release();
        }
        mouseDown = false;
        touchFrom = null;
        lift = 0;
        mouseDownTargets.forEach(watch => {
            const mouseUpCallback = watch[1].mouseUp;
            mouseUpCallback && mouseUpCallback();
        });
        mouseDownTargets.length = 0;
    };

    document.addEventListener('pointermove', pointerMoveListener, {passive: false});
    document.addEventListener('pointerdown', pointerDownListener, {passive: false});
    document.addEventListener('pointerup', pointerUpListener);
    document.addEventListener('pointercancel', pointerUpListener);

    const dragControl = (target: MouseDragEntity, callbacks: InputCallbacks) => {
        mouseOutTargets.push([target, callbacks]);
    };

    const update = () => {
        syncHoverTargets(0);
        for (let i = mouseOverTargets.length - 1; i >= 0; --i) {
            const watch = mouseOverTargets[i];
            const callbacks = watch[1];
            mouseDown && callbacks.mouseDownUpdate && callbacks.mouseDownUpdate();
        }
    };

    const shutdown = () => {
        document.removeEventListener('pointermove', pointerMoveListener);
        document.removeEventListener('pointerdown', pointerDownListener);
        document.removeEventListener('pointerup', pointerUpListener);
        document.removeEventListener('pointercancel', pointerUpListener);
    };

    return {
        update,
        dragControl,
        mousePos,
        isMouseDown: () => mouseDown,
        shutdown,
        targets: mouseOverTargets
    };
};
