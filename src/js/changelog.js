"use strict"
import { handleFakeLinks } from "./modules/fake-links.js"
import * as bootstrap from "./thirdparty/bootstrap.bundle.min.js"

const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]')
const tooltipList = [...tooltipTriggerList].map(tooltipTriggerElement => new bootstrap.Tooltip(tooltipTriggerElement))
const secretItems = document.getElementsByClassName("secret-item")

handleFakeLinks()
async function handleSecretSettingsVisibility() {
    const secretSettingsVisible = (await chrome.storage.local.get())["secretSettingsVisible"]

    if (secretSettingsVisible === true) {
        Array.from(secretItems).forEach(element => {
            if (element instanceof HTMLUListElement && element.childElementCount > 1) {
                Array.from(element.children).forEach(element => {
                    if (element instanceof HTMLLIElement) {
                        const secretBadge = document.createElement("span")
                        const textNode = document.createTextNode(" ")
                        secretBadge.classList.add("badge", "rounded-pill", "theme-warning")
                        secretBadge.innerHTML = "Secret!"
                        element.insertBefore(textNode, element.firstChild)
                        element.insertBefore(secretBadge, element.firstChild)
                    }
                })
            } else {
                const secretBadge = document.createElement("span")
                const textNode = document.createTextNode(" ")
                secretBadge.classList.add("badge", "rounded-pill", "theme-warning")
                secretBadge.innerHTML = "Secret!"
                element.insertBefore(textNode, element.firstChild)
                element.insertBefore(secretBadge, element.firstChild)
            }
            element.hidden = false
        })
    }
}
handleSecretSettingsVisibility()