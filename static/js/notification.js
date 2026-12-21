
const VAPID_PUBLIC_KEY = "BDjGgJfzWtOBDP8liSddOhrl0eYrgovs5rSpPD8RX3FDLSq1KJvL85VLI7d8nhFzPQJK3h5pr1hDBVP9KD9gd_A";

function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);

    const base64 = (base64String + padding)
        .replace(/-/g, '+')
        .replace(/_/g, '/');

    const rawData = window.atob(base64);

    return Uint8Array.from([...rawData].map(char => char.charCodeAt(0)));
}


async function sendNotification(){
    if (!("serviceWorker" in navigator)) {
        console.log("登録されていません");
        return;
    }

    try {
        const registration = await navigator.serviceWorker.register("/sw.js");
        console.log("対応できます", registration);

        const readyRegistration = await navigator.serviceWorker.ready;

        let subscription = await readyRegistration.pushManager.getSubscription();

        if (subscription && Notification.permission === "granted") {
            const newkey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
            const oldkey = new Uint8Array(subscription.options.applicationServerKey);
            if (oldkey.join() !== newkey.join()) {
                await subscription.unsubscribe();
                subscription = await readyRegistration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: newkey
                });
            }
        }

        if (subscription && Notification.permission === "granted") {
            const response = await fetch("/save_subscription", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(subscription.toJSON())
            });
        if (!response.ok) {
            console.log("同期失敗: " + response.status);
        } else {
            console.log("同期成功");
        }
        }
    } catch (error) {
        console.error("対応できません", error);
    }
}

document.addEventListener("DOMContentLoaded", sendNotification);

async function requestNotificationPermission() {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
        console.log("通知の許可が拒否されました");
        return;
    }

    try {
        const registration = await navigator.serviceWorker.ready;
        let subscription = await registration.pushManager.getSubscription();
        if (!subscription) {
            subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
            });
        }
        const response = await fetch("/save_subscription", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(subscription.toJSON())
        });
        const result = await response.json();
        console.log("Flaskの返答：", result);
        if (response.ok && result.status === "success") {
            location.reload();
        }
    }   catch (error) {
        console.error("通知の許可が与えられませんでした", error);
    }
}

document.addEventListener("DOMContentLoaded", function() {
    const button = document.getElementById("notification-button");
    if (button) {
        button.addEventListener("click", requestNotificationPermission);
    }
});