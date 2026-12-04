(function () {
    var form = document.getElementById('form');
    if (!form) return;

    var nameInput = document.getElementById('f-name');
    var emailInput = document.getElementById('f-email');
    var messageInput = document.getElementById('f-msg');
    var errorMessage = document.getElementById('f-err');
    var ready = document.getElementById('ready');
    var readyTitle = ready.querySelector('.ready-heading h3');
    var readyDescription = ready.querySelector('p');
    var mailLink = document.getElementById('r-mail');
    var messageOutput = document.getElementById('r-text');
    var copyButton = document.getElementById('r-copy');
    var editButton = document.getElementById('r-edit');
    var submitButton = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async function (event) {
        event.preventDefault();

        var name = nameInput.value.trim();
        var email = emailInput.value.trim();
        var message = messageInput.value.trim();
        var topic = (form.querySelector('input[name="topic"]:checked') || {}).value || 'Just saying hi';

        if (!name) {
            errorMessage.textContent = 'Please add your name.';
            nameInput.focus();
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            errorMessage.textContent = 'Please enter a valid email address so I can reply.';
            emailInput.focus();
            return;
        }
        if (message.length < 10) {
            errorMessage.textContent = 'Please write a short message (at least one sentence).';
            messageInput.focus();
            return;
        }

        errorMessage.textContent = '';
        var originalButton = submitButton.innerHTML;
        submitButton.disabled = true;
        submitButton.textContent = 'Sending...';

        try {
            var response = await fetch('/api/send-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    Your_name: name,
                    Your_email: email,
                    "What's_it_about?": topic,
                    Message: message
                })
            });
            var result = await response.json().catch(function () { return {}; });
            if (!response.ok) throw new Error(result.error || 'Unable to send your message. Please try again.');

            messageOutput.textContent = 'Subject: ' + topic + ' from ' + name + '\n\n' + message + '\n\nfrom\n' + name + '\n' + email + '\n' + topic;
            readyTitle.textContent = 'Message sent';
            readyDescription.textContent = 'Thanks for reaching out. Your message was sent successfully.';
            mailLink.hidden = true;
            form.hidden = true;
            ready.hidden = false;
            copyButton.focus();
        } catch (error) {
            errorMessage.textContent = error.message || 'Unable to send your message. Please try again.';
        } finally {
            submitButton.disabled = false;
            submitButton.innerHTML = originalButton;
        }
    });

    copyButton.addEventListener('click', async function () {
        try {
            await navigator.clipboard.writeText(messageOutput.textContent);
            copyButton.textContent = 'Copied';
        } catch (error) {
            var range = document.createRange();
            range.selectNodeContents(messageOutput);
            var selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            document.execCommand('copy');
            selection.removeAllRanges();
            copyButton.textContent = 'Copied';
        }
        window.setTimeout(function () { copyButton.textContent = 'Copy message'; }, 1800);
    });

    editButton.addEventListener('click', function () {
        ready.hidden = true;
        form.hidden = false;
        messageInput.focus();
    });
})();