interface Bindings {
    running(): boolean;
    loading(): boolean;
    settingsOpen(): boolean;
    start(): Promise<void>;
    action(key: string): void;
    closeSettings(): void;
    visibility(): void;
}
export function bindInput(keys: Set<string>, bindings: Bindings) {
    addEventListener('keydown', e => {
        const k = e.key.toLowerCase();
        if ((document.getElementById('privacyDialog') as HTMLDialogElement).open)
            return;
        if (bindings.settingsOpen()) {
            if (k === 'escape') {
                e.preventDefault();
                bindings.closeSettings();
            }
            return;
        }
        if (e.target instanceof HTMLSelectElement && ['arrowup','arrowdown','enter',' '].includes(k)) return;
        if (bindings.running() && ['enter', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k))
            e.preventDefault();
        if (bindings.running() && e.target instanceof HTMLButtonElement && k === 'enter') {
            e.preventDefault();
        }
        if (!bindings.running()) {
            if (k === 'enter' && !e.repeat && !bindings.loading() && !(e.target instanceof HTMLButtonElement) && !(e.target instanceof HTMLInputElement)) {
                e.preventDefault();
                void bindings.start();
            }
            return;
        }
        keys.add(k);
        if (!e.repeat)
            bindings.action(k);
    });
    addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => keys.clear());
    document.addEventListener('visibilitychange', () => {
        keys.clear();
        bindings.visibility();
    });
    for (const b of document.querySelectorAll<HTMLButtonElement>('[data-key]')) {
        const k = b.dataset.key!;
        b.addEventListener('pointerdown', e => {
            e.preventDefault();
            b.setPointerCapture(e.pointerId);
            keys.add(k);
        });
        for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
            b.addEventListener(ev, () => keys.delete(k));
    }
    for (const b of document.querySelectorAll<HTMLButtonElement>('[data-action]'))
        b.onclick = () => bindings.action(b.dataset.action!);
}
