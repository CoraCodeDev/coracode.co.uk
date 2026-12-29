(function () {
    'use strict';

    var STORAGE_KEY = 'coracode-analytics-consent';
    var banner = document.getElementById('consent-banner');
    if (!banner) {
        return;
    }

    function readChoice() {
        try {
            return localStorage.getItem(STORAGE_KEY);
        } catch (e) {
            return null;
        }
    }

    function updateConsent(choice) {
        try {
            if (typeof gtag !== 'function') {
                return;
            }
            if (choice === 'accepted') {
                gtag('consent', 'update', {
                    'analytics_storage': 'granted',
                    'ad_storage': 'denied'
                });
            } else if (choice === 'rejected') {
                gtag('consent', 'update', {
                    'analytics_storage': 'denied',
                    'ad_storage': 'denied'
                });
            }
        } catch (e) {}
    }

    var stored = readChoice();
    if (stored === 'accepted' || stored === 'rejected') {
        // The inline head script has already applied this choice before
        // the GA config. Keep the banner hidden so returning visitors
        // see no flash.
        banner.hidden = true;
        return;
    }

    banner.hidden = false;

    function choose(choice) {
        try {
            localStorage.setItem(STORAGE_KEY, choice);
        } catch (e) {}
        updateConsent(choice);
        banner.hidden = true;
    }

    var acceptButton = document.getElementById('consent-accept');
    var rejectButton = document.getElementById('consent-reject');
    if (acceptButton) {
        acceptButton.addEventListener('click', function () {
            choose('accepted');
        });
    }
    if (rejectButton) {
        rejectButton.addEventListener('click', function () {
            choose('rejected');
        });
    }
})();
