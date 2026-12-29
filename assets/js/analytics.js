(function () {
    'use strict';

    function send(eventName, params) {
        try {
            if (typeof gtag === 'function') {
                gtag('event', eventName, params || {});
            }
        } catch (e) {}
    }

    function copyKind(element) {
        try {
            var explicit = element.getAttribute('data-copy-kind');
            if (explicit) {
                return explicit.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) || 'copy-button';
            }
            var text = (element.textContent || '').trim().replace(/\s+/g, ' ');
            if (/^docker\s+pull\b/i.test(text)) {
                return 'docker-pull';
            }
            if (text) {
                var first = text.split(' ')[0].toLowerCase().replace(/[^a-z0-9_-]/g, '');
                if (first) {
                    return first.slice(0, 40);
                }
            }
        } catch (e) {}
        return 'copy-button';
    }

    document.addEventListener('click', function (event) {
        try {
            var target = event.target;
            if (!target || typeof target.closest !== 'function') {
                return;
            }

            var copyElement = target.closest('[data-copy], .copy-btn, .copy-button, .docker-chip');
            if (copyElement && !copyElement.closest('a')) {
                // Only the kind/first token is sent, never the clipboard content.
                send('copy_click', {'copy_text_kind': copyKind(copyElement)});
                return;
            }

            var link = target.closest('a');
            if (!link) {
                return;
            }

            var href = link.getAttribute('href') || '';
            if (!href || href.charAt(0) === '#') {
                return;
            }

            var url;
            try {
                url = new URL(href, window.location.href);
            } catch (e) {
                return;
            }

            if (url.protocol !== 'http:' && url.protocol !== 'https:') {
                return;
            }

            if (url.pathname.indexOf('/assets/agents/') === 0 && /\.md$/i.test(url.pathname)) {
                send('file_download', {'file_name': url.pathname.split('/').pop()});
                return;
            }

            if (url.host !== window.location.host) {
                send('outbound_click', {'link_host': url.host, 'link_url': url.href});
            } else {
                send('internal_click', {'link_path': url.pathname});
            }
        } catch (e) {}
    });
})();
