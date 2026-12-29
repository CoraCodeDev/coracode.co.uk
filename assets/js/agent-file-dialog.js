(function () {
    'use strict';

    var dialog = document.getElementById('agent-file-dialog');
    var titleEl = document.getElementById('agent-file-dialog-title');
    var contentEl = document.getElementById('agent-file-dialog-content');
    var noteEl = document.getElementById('agent-file-dialog-note');
    var copyButton = document.getElementById('agent-file-copy');
    var downloadLink = document.getElementById('agent-file-download');

    if (!dialog || !titleEl || !contentEl || !noteEl || !copyButton || !downloadLink) {
        return;
    }

    if (typeof dialog.showModal !== 'function') {
        return;
    }

    if (!('fetch' in window)) {
        return;
    }

    var buttons = document.querySelectorAll('[data-agent-file]');
    if (!buttons.length) {
        return;
    }

    document.documentElement.classList.add('js-agent-reader');

    var currentText = '';
    var requestId = 0;
    var copyTimer = null;

    function setNote(message) {
        noteEl.textContent = message;
    }

    function resetCopyButton() {
        if (copyTimer) {
            window.clearTimeout(copyTimer);
            copyTimer = null;
        }
        copyButton.textContent = 'Copy';
    }

    function copyWithTextarea(text) {
        var textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.top = '-9999px';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        textarea.setSelectionRange(0, text.length);
        var copied = false;
        try {
            copied = document.execCommand('copy');
        } catch (error) {
            copied = false;
        }
        document.body.removeChild(textarea);
        return copied;
    }

    function handleCopy() {
        if (!currentText) {
            setNote('The file has not loaded yet. Try again in a moment, or use the download link.');
            return;
        }

        function succeeded() {
            copyButton.textContent = 'Copied';
            if (copyTimer) {
                window.clearTimeout(copyTimer);
            }
            copyTimer = window.setTimeout(function () {
                copyButton.textContent = 'Copy';
                copyTimer = null;
            }, 2000);
            setNote('Copied to your clipboard.');
        }

        function failed() {
            if (copyWithTextarea(currentText)) {
                succeeded();
            } else {
                setNote('Copy did not work here. Select the text above and copy it manually, or use the download link.');
            }
        }

        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(currentText).then(succeeded, failed);
        } else {
            failed();
        }
    }

    function openDialog(title, url) {
        currentText = '';
        resetCopyButton();
        setNote('');

        var fileName = url.slice(url.lastIndexOf('/') + 1);
        titleEl.textContent = title + ' example file';
        downloadLink.href = url;
        downloadLink.textContent = 'Download ' + fileName;
        contentEl.textContent = 'Loading...';
        contentEl.scrollTop = 0;

        if (!dialog.open) {
            dialog.showModal();
        }

        requestId += 1;
        var thisRequest = requestId;

        fetch(url).then(function (response) {
            if (!response.ok) {
                throw new Error('Request failed');
            }
            return response.text();
        }).then(function (text) {
            if (thisRequest !== requestId) {
                return;
            }
            currentText = text;
            // Fetched text is inserted as text only, never parsed as markup,
            // so the contents of a file cannot inject markup or script.
            contentEl.textContent = text;
            contentEl.scrollTop = 0;
        }).catch(function () {
            if (thisRequest !== requestId) {
                return;
            }
            currentText = '';
            contentEl.textContent = 'Could not load this example file.';
            setNote('This file could not be loaded here. The download link below still works.');
        });
    }

    document.addEventListener('click', function (event) {
        var trigger = event.target && typeof event.target.closest === 'function'
            ? event.target.closest('[data-agent-file]')
            : null;
        if (!trigger) {
            return;
        }
        var url = trigger.getAttribute('data-agent-file');
        var title = trigger.getAttribute('data-agent-title') || 'Agent';
        if (!url) {
            return;
        }
        try {
            openDialog(title, url);
        } catch (error) {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
    });

    copyButton.addEventListener('click', handleCopy);

    dialog.querySelectorAll('[data-agent-file-close]').forEach(function (button) {
        button.addEventListener('click', function () {
            dialog.close();
        });
    });

    dialog.addEventListener('click', function (event) {
        if (event.target === dialog) {
            dialog.close();
        }
    });

    dialog.addEventListener('close', function () {
        requestId += 1;
        currentText = '';
        resetCopyButton();
    });
})();
