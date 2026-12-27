import { useEffect } from 'react';
import { router } from '@inertiajs/react';

const LEAVE_MESSAGE = 'You have unsaved changes that will be lost. Leave this page?';

export function useUnsavedChangesWarning(hasUnsavedChanges) {
    useEffect(() => {
        if (!hasUnsavedChanges) {
            return;
        }

        function warnOnUnload(event) {
            event.preventDefault();
            event.returnValue = LEAVE_MESSAGE;

            return LEAVE_MESSAGE;
        }

        window.addEventListener('beforeunload', warnOnUnload);

        const stopListening = router.on('before', (event) => {
            const { method, preserveState } = event.detail.visit;

            if (method === 'get' && !preserveState && !window.confirm(LEAVE_MESSAGE)) {
                event.preventDefault();
            }
        });

        return () => {
            window.removeEventListener('beforeunload', warnOnUnload);
            stopListening();
        };
    }, [hasUnsavedChanges]);
}
