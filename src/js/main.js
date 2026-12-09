"use strict"
import * as bootstrap from "./thirdparty/bootstrap.bundle.min.js"
const popoverTriggerList = document.querySelectorAll('[data-bs-toggle="popover"]')
const popoverList = [...popoverTriggerList].map(popoverTriggerElement => new bootstrap.Popover(popoverTriggerElement))

/**
 * This function sets the content of a Bootstrap popover.
 * @param {(HTMLElement | string)} triggerElement HTML element (`HTMLElement`) or a CSS selector (`string`) that represents the popover's trigger element
 * @param {string} content The content of the popover in question
 */
export function setPopoverText(triggerElement, content) {
    const popover = bootstrap.Popover.getInstance(triggerElement)
    popover._config.content = content
    popover.setContent()
}

import { getTodaysEvents, dateString, getCurrentDateString } from "./modules/calendar-api.js"
import { getLetterDay } from "./modules/letter-day-extractor.js"
import { updateTime12hour, updateTime24hour, updateTimeAmPm } from "./modules/clock-manager.js"
import { letterDayElement, sealElement, errorToast, currentTimeZone, errorToastContent, powerSchoolButton, powerSchoolTeacherURL, powerSchoolStudentURL, validFonts, schoolCalendarButton, customLinkTemplate, buttonContainer, previewLayoutToastSelected, previewLayoutToast, clubHubButton, clockElement, contentElement, backgroundElement, backgroundOverlay, videoBackgroundToggleButton, bellScheduleOldButtonTourTarget, bellScheduleButtonTourTarget, performanceCountersButton, bellScheduleButtonOuter, bellScheduleDialogSwitchButton, bellScheduleNonImageDialogSwitchButton, backgroundList, holidayToast, holidayToastMessage, refreshToast } from "./modules/global-constants.js"
import { openPasscodeDialog } from "./modules/passcode-dialog.js"
import { handleFakeLinks } from "./modules/fake-links.js"
import { runMigrations } from "./modules/migrations.js"
import { getInternalConfigMode } from "./modules/config-mode.js"
import { getSeasonalBackground } from "./modules/seasonal-backgrounds.js"
import { handleTourButton } from "./tour.js"
import { getCustomBackgroundData } from "./modules/background-fetcher.js"

let checkLetterDayChangeInterval
const performanceCounters = {
    /**
     * The time, in milliseconds it took for everything to load (excluding migrations, which are `await` and stall the loading function on purpose)
     */
    everything: null,
    /**
     * The time, in milliseconds it took to run migrations.
     */
    runMigrations: null,
    /**
     * The time, in milliseconds it took for the letter day to load
     */
    loadLetterDay: null,
    /**
     * The time, in milliseconds it took for internal config mode changes to load
     */
    applyInternalConfigModeChanges: null,
    /**
     * The time, in milliseconds it took for the clock to load
     */
    handleClock: null,
    /**
     * The time, in milliseconds it took for layout settings to load
     */
    loadLayoutSettings: null,
    /**
     * The time, in milliseconds it took for button settings to load
     */
    loadButtonSettings: null,
    /**
     * The time, in milliseconds it took for font settings to load
     */
    loadFontSettings: null,
    /**
     * The time, in milliseconds it took for background settings to load
     */
    loadBackgroundSettings: null,
    /**
     * The time, in milliseconds it took for bell schedule settings to load
     */
    loadBellScheduleSettings: null
}

const eventChannel = new BroadcastChannel("internal-event")

async function loadLetterDay() {
    try {
        const todaysEvents = await getTodaysEvents()
        let letterDay = getLetterDay(todaysEvents)
        console.log(`Current Letter Day: ${letterDay}`)
        switch (letterDay) {
            case "🤷‍♂️":
                // "US/Eastern" and "EST5EDT" are linked to "America/New_York" so we have to check for them too. This may not be necessary, but I don't care. https://en.wikipedia.org/wiki/List_of_tz_database_time_zones
                if (currentTimeZone == "America/New_York" || currentTimeZone == "US/Eastern" || currentTimeZone == "EST5EDT") {
                    setPopoverText(letterDayElement, `No letter day found for today.<br><small class="form-text fs-xs">Last updated on ${Temporal.Now.plainDateTimeISO().toLocaleString("en-US")}. <a href="#" class="refresh-link">Refresh the page</a> to check again.</small>`)
                } else {
                    setPopoverText(letterDayElement, `<small class="form-text fs-xs">⚠️ This letter day is based on Prep's time zone, which doesn't match yours (${currentTimeZone}). <a href="https://github.com/spp-programming/SPPrep-New-Tab-Next/wiki/Handling-time-zone-issues">Learn more</a></small><br>No letter day found for today.<small class="form-text fs-xs">Last updated on ${Temporal.Now.plainDateTimeISO().toLocaleString("en-US")} in your local time zone. <a href="#" class="refresh-link">Refresh the page</a> to check again.</small>`)
                    letterDay = `⚠️ ${letterDay}`
                }
                break
            case "😐":
                setPopoverText(letterDayElement, "Multiple letter days were found for today.<br>This is most probably a bug.")
                break
            default:
                // "US/Eastern" and "EST5EDT" are linked to "America/New_York" so we have to check for them too. This may not be necessary, but I don't care. https://en.wikipedia.org/wiki/List_of_tz_database_time_zones
                if (currentTimeZone == "America/New_York" || currentTimeZone == "US/Eastern" || currentTimeZone == "EST5EDT") {
                    setPopoverText(letterDayElement, `<span>The current letter day is ${letterDay}-DAY.</span><br><small class="form-text text-xs">Last updated on ${Temporal.Now.plainDateTimeISO().toLocaleString("en-US")}. <a href="#" class="refresh-link">Refresh the page</a> to check again.</small>`)
                } else {
                    setPopoverText(letterDayElement, `<small class="form-text fs-xs">⚠️ This letter day is based on Prep's time zone, which doesn't match yours (${currentTimeZone}). <a href="https://github.com/spp-programming/SPPrep-New-Tab-Next/wiki/Handling-time-zone-issues">Learn more</a></small><br><span class="text-md">The current letter day is ${letterDay}-DAY.</span><br><small class="form-text fs-xs">Last updated on ${Temporal.Now.plainDateTimeISO().toLocaleString("en-US")} in your local time zone. <a href="#" class="refresh-link">Refresh the page</a> to check again.</small>`)
                    letterDay = `⚠️ ${letterDay}`
                }
            letterDay = `${letterDay}-DAY`
        }
        letterDayElement.innerHTML = letterDay
        checkLetterDayChangeInterval = setInterval(checkLetterDayChange, 1)
    } catch (error) {
        console.log(error)
        letterDayElement.innerHTML = "🤯"
        if (navigator.onLine === false) {
            setPopoverText(letterDayElement, "No internet connection!<br><small class=\"form-text fs-xs\">Hit refresh to try again.</small>")
            errorToastContent.innerHTML = "🤯 Couldn't query School Calendar.<br><small class=\"form-text fs-xs\">Check your internet connection. To try querying it again, <a href=\"#\" class=\"refresh-link\">refresh the page</a>.</small>"
        } else {
            setPopoverText(letterDayElement, "Woah! Something went wrong.<br><small class=\"form-text fs-xs\">Hit refresh to try again.</small>")
            errorToastContent.innerHTML = "🤯 Couldn't query School Calendar.<br><small class=\"form-text fs-xs\">To try querying it again, <a href=\"#\" class=\"refresh-link\">refresh the page</a>.</small>"
        }
        bootstrap.Toast.getOrCreateInstance(errorToast).show()
    }
}

function checkLetterDayChange() {
    if (getCurrentDateString() !== dateString) {
        console.log("date changed!")
        console.log(`start date: ${dateString}`)
        console.log(`current date: ${getCurrentDateString()}`)
        letterDayElement.innerHTML = "⚠️"
        setPopoverText(letterDayElement, "Date changed!<br><small class=\"form-text fs-xs\">To load the letter day, <a href=\"#\" class=\"refresh-link\">refresh the page</a>.</small>")
        clearInterval(checkLetterDayChangeInterval)
    }
}

async function applyInternalConfigModeChanges() {
    const internalConfigMode = await getInternalConfigMode()
    switch (internalConfigMode) {
        case "student":
            powerSchoolButton.href = powerSchoolStudentURL
            break
        case "staff":
            powerSchoolButton.href = powerSchoolTeacherURL
            break
    }
}

async function loadLayoutSettings() {
    try {
        const storedSettingsEnableSplitLayoutSelection = (await chrome.storage.local.get())["settings_enableSplitLayoutSelection"]
        if (new URLSearchParams(document.location.search).get("preview-layout") === "split") {
            previewLayoutToastSelected.innerText = "split"
            bootstrap.Toast.getOrCreateInstance(previewLayoutToast).show()
        }
        if (new URLSearchParams(document.location.search).get("preview-layout") === "stacked") {
            previewLayoutToastSelected.innerText = "stacked"
            bootstrap.Toast.getOrCreateInstance(previewLayoutToast).show()
        } else if (storedSettingsEnableSplitLayoutSelection === true || new URLSearchParams(document.location.search).get("preview-layout") === "split") {
            backgroundOverlay.hidden = true
            contentElement.classList.add("split-layout")
            buttonContainer.classList.add("split-layout")
        }
    } catch (error) {
        console.error(error)
        alert(`Oops, something went wrong while loading layout settings. This is not supposed to be happening! If you can reproduce this issue, report it here: https://github.com/spp-programming/SPPrep-New-Tab-Next/issues\n\n${error}`)
    }
}

async function loadFontSettings() {
    try {
        const storedSecretSettingsFontSelection = (await chrome.storage.local.get())["secretSettings_fontSelection"]
        if (validFonts.includes(storedSecretSettingsFontSelection)) {
            document.body.classList.add(`font-${storedSecretSettingsFontSelection}`)
        } else {
            document.body.classList.add("font-azeret-mono")
        }
        clockElement.classList.add("fade-in")
        letterDayElement.classList.add("fade-in")
    } catch (error) {
        console.error(error)
        alert(`Oops, something went wrong while loading font settings. This is not supposed to be happening! If you can reproduce this issue, report it here: https://github.com/spp-programming/SPPrep-New-Tab-Next/issues\n\n${error}`)
    }
}

async function loadButtonSettings() {
    try {
        const storedSettingsNewBellScheduleButtonSelection = (await chrome.storage.local.get())["settings_newBellScheduleButtonSelection"]
        const storedSettingsHideSchoolCalendarSelection = (await chrome.storage.local.get())["settings_hideSchoolCalendarSelection"]
        const storedSettingsHideClubHubSelection = (await chrome.storage.local.get())["settings_hideClubHubSelection"]
        const storedSettingsEnableCustomLinksSelection = (await chrome.storage.local.get())["settings_enableCustomLinksSelection"]
        const storedSettingsCustomLink1Enabled = (await chrome.storage.local.get())["settings_customLink1Enabled"]
        const storedSettingsCustomLink2Enabled = (await chrome.storage.local.get())["settings_customLink2Enabled"]
        const storedSettingsCustomLink3Enabled = (await chrome.storage.local.get())["settings_customLink3Enabled"]
        const storedSettingsCustomLink1IconURL = (await chrome.storage.local.get())["settings_customLink1IconURL"]
        const storedSettingsCustomLink2IconURL = (await chrome.storage.local.get())["settings_customLink2IconURL"]
        const storedSettingsCustomLink3IconURL = (await chrome.storage.local.get())["settings_customLink3IconURL"]
        const storedSettingsCustomLink1Name = (await chrome.storage.local.get())["settings_customLink1Name"]
        const storedSettingsCustomLink2Name = (await chrome.storage.local.get())["settings_customLink2Name"]
        const storedSettingsCustomLink3Name = (await chrome.storage.local.get())["settings_customLink3Name"]
        const storedSettingsCustomLink1URL = (await chrome.storage.local.get())["settings_customLink1URL"]
        const storedSettingsCustomLink2URL = (await chrome.storage.local.get())["settings_customLink2URL"]
        const storedSettingsCustomLink3URL = (await chrome.storage.local.get())["settings_customLink3URL"]
        if (storedSettingsNewBellScheduleButtonSelection === true) {
            bellScheduleOldButtonTourTarget.parentElement.hidden = true
            bellScheduleButtonTourTarget.parentElement.hidden = false
        }
        if (storedSettingsHideSchoolCalendarSelection === true) {
            schoolCalendarButton.hidden = true
        }
        if (storedSettingsHideClubHubSelection === true) {
            clubHubButton.hidden = true
        }
        if (storedSettingsEnableCustomLinksSelection === true) {
            if (storedSettingsCustomLink1Enabled === true && typeof(storedSettingsCustomLink1URL) === "string") {
                let name = "Custom link #1"
                let iconURL = "./img/icons/globe2.svg"
                const url = storedSettingsCustomLink1URL
                if (typeof(storedSettingsCustomLink1Name) === "string" && storedSettingsCustomLink1Name.trim() !== "") {
                    name = storedSettingsCustomLink1Name.trim()
                }
                if (typeof(storedSettingsCustomLink1IconURL) === "string") {
                    iconURL = storedSettingsCustomLink1IconURL
                }
                const content = customLinkTemplate.content.firstElementChild.cloneNode(true)
                content.title = name
                content.href = url
                content.querySelector("img").src = iconURL
                buttonContainer.appendChild(content)
                new bootstrap.Tooltip(content)
            }
            if (storedSettingsCustomLink2Enabled === true && typeof(storedSettingsCustomLink1URL) === "string") {
                let name = "Custom link #2"
                let iconURL = "./img/icons/globe2.svg"
                const url = storedSettingsCustomLink2URL
                if (typeof(storedSettingsCustomLink2Name) === "string" && storedSettingsCustomLink2Name.trim() !== "") {
                    name = storedSettingsCustomLink2Name.trim()
                }
                if (typeof(storedSettingsCustomLink2IconURL) === "string") {
                    iconURL = storedSettingsCustomLink2IconURL
                }
                const content = customLinkTemplate.content.firstElementChild.cloneNode(true)
                content.title = name
                content.href = url
                content.querySelector("img").src = iconURL
                buttonContainer.appendChild(content)
                new bootstrap.Tooltip(content)
            }
            if (storedSettingsCustomLink3Enabled === true && typeof(storedSettingsCustomLink1URL) === "string") {
                let name = "Custom link #3"
                let iconURL = "./img/icons/globe2.svg"
                const url = storedSettingsCustomLink3URL
                if (typeof(storedSettingsCustomLink3Name) === "string" && storedSettingsCustomLink3Name.trim() !== "") {
                    name = storedSettingsCustomLink3Name.trim()
                }
                if (typeof(storedSettingsCustomLink3IconURL) === "string") {
                    iconURL = storedSettingsCustomLink3IconURL
                }
                const content = customLinkTemplate.content.firstElementChild.cloneNode(true)
                content.title = name
                content.href = url
                content.querySelector("img").src = iconURL
                buttonContainer.appendChild(content)
                new bootstrap.Tooltip(content)
            }
        }
        buttonContainer.classList.add("fade-in")
    } catch (error) {
        console.error(error)
        alert(`Oops, something went wrong while loading button settings. This is not supposed to be happening! If you can reproduce this issue, report it here: https://github.com/spp-programming/SPPrep-New-Tab-Next/issues\n\n${error}`)
    }
}

async function loadBackgroundSettings() {
    try {
        const storedSecretSettingsBackgroundSelection = (await chrome.storage.local.get())["secretSettings_backgroundSelection"]
        const storedSecretSettingsGradientSelection = (await chrome.storage.local.get())["secretSettings_gradientSelection"]
        const storedSecretSettingsGradientDisabled = (await chrome.storage.local.get())["secretSettings_gradientDisabled"]
        const staticBackground = document.createElement("img")
        staticBackground.id = "static-background"
        staticBackground.alt = ""
        staticBackground.ariaHidden = true
        if (Object.values(backgroundList).map(background => background.name).includes(storedSecretSettingsBackgroundSelection) === true) {
            switch (storedSecretSettingsBackgroundSelection) {
                case "custom":
                    const backgroundData = await getCustomBackgroundData()
                    if (backgroundData.type !== "none") {
                        try {
                            if (backgroundData.type === "image") {
                                staticBackground.src = backgroundData.url
                                backgroundElement.appendChild(staticBackground)
                            }
                            if (backgroundData.type === "video") {
                                const videoBackground = document.createElement("video")
                                const videoBackgroundPosition = (await chrome.storage.local.get())["secretSettings_customBackgroundVideoPosition"]
                                videoBackground.id = "video-background"
                                if (typeof videoBackgroundPosition === "number") {
                                    videoBackgroundToggleButton.innerHTML = "<i class=\"bi bi-play-circle\" aria-hidden=\"true\"></i> Unpause video background</a>"
                                    videoBackground.currentTime = videoBackgroundPosition
                                } else {
                                    videoBackground.autoplay = true
                                }
                                videoBackground.muted = true
                                videoBackground.loop = true
                                videoBackground.playsInline = true
                                videoBackground.tabIndex = -1
                                videoBackground.ariaHidden = true
                                const videoBackgroundSource = document.createElement("source")
                                videoBackgroundSource.src = backgroundData.url
                                videoBackground.appendChild(videoBackgroundSource)
                                backgroundElement.appendChild(videoBackground)
                                videoBackgroundToggleButton.parentElement.hidden = false
                                videoBackgroundToggleButton.addEventListener("click", (event) => {
                                    event.preventDefault()
                                    if (videoBackground.paused === false) {
                                        videoBackground.pause()
                                        videoBackgroundToggleButton.innerHTML = "<i class=\"bi bi-play-circle\" aria-hidden=\"true\"></i> Unpause video background</a>"
                                        chrome.storage.local.set({ secretSettings_customBackgroundVideoPosition: videoBackground.currentTime })
                                    } else {
                                        videoBackground.autoplay = true
                                        videoBackground.play()
                                        videoBackgroundToggleButton.innerHTML = "<i class=\"bi bi-pause-circle\" aria-hidden=\"true\"></i> Pause video background</a>"
                                        chrome.storage.local.remove(["secretSettings_customBackgroundVideoPosition"])
                                    }
                                })
                            }
                        } catch (error) {
                            // If fetch() fails for whatever reason (for example, on an invalid data URL), just log the error but move on with the rest of the function.
                            console.error(error)
                        }
                    }
                    break
                case "seasonal":
                    staticBackground.src = getSeasonalBackground()
                    backgroundElement.appendChild(staticBackground)
                    break
                default:
                    staticBackground.src = Object.values(backgroundList).filter(background => background.name === storedSecretSettingsBackgroundSelection)[0].file
                    backgroundElement.appendChild(staticBackground)
            }
        } else {
            staticBackground.src = getSeasonalBackground()
            backgroundElement.appendChild(staticBackground)
        }
        if (/^#[0-9A-F]{6}$/i.test(storedSecretSettingsGradientSelection)) {
            document.documentElement.style.setProperty("--gradient-color", storedSecretSettingsGradientSelection)
        } else {
            document.documentElement.style.setProperty("--gradient-color", "#9b042a")
        }
        if (storedSecretSettingsGradientDisabled === true) {
            backgroundOverlay.hidden = true
        }
        backgroundElement.classList.add("fade-in")
    } catch (error) {
        console.error(error)
        alert(`Oops, something went wrong while loading background settings. This is not supposed to be happening! If you can reproduce this issue, report it here: https://github.com/spp-programming/SPPrep-New-Tab-Next/issues\n\n${error}`)
    }
}

async function loadBellScheduleSettings() {
    const bellScheduleVariant = (await chrome.storage.local.get())["settings_bellScheduleVariant"]
    switch (bellScheduleVariant) {
        case "classic":
            Array.from(bellScheduleButtonOuter).forEach(/** @param {HTMLElement} element */ element => {
                element.dataset.bsTarget = "#bell-schedule-dialog"
            })
            break
        case "non-image":
            Array.from(bellScheduleButtonOuter).forEach(/** @param {HTMLElement} element */ element => {
                element.dataset.bsTarget = "#bell-schedule-non-image-dialog"
            })
            break
        default:
            Array.from(bellScheduleButtonOuter).forEach(/** @param {HTMLElement} element */ element => {
                element.dataset.bsTarget = "#bell-schedule-dialog"
            })
            break
    }
    bellScheduleDialogSwitchButton.addEventListener("click", async () => {
        chrome.storage.local.set({ settings_bellScheduleVariant: "non-image" })
    })
    bellScheduleNonImageDialogSwitchButton.addEventListener("click", async () => {
        chrome.storage.local.set({ settings_bellScheduleVariant: "classic" })
    })
}

async function handleClock() {
    try {
        const storedSettingsClockModeSelection = (await chrome.storage.local.get())["settings_clockModeSelection"]
        switch (storedSettingsClockModeSelection) {
            case "12hour":
                console.log("Using the \"12hour\" clock mode. (set from extension storage)")
                updateTime12hour()
                setInterval(updateTime12hour, 1)
                break
            case "ampm":
                console.log("Using the \"ampm\" clock mode. (set from extension storage)")
                updateTimeAmPm()
                setInterval(updateTimeAmPm, 1)
                break
            case "24hour":
                console.log("Using the \"24hour\" clock mode. (set from extension storage)")
                updateTime24hour()
                setInterval(updateTime24hour, 1)
                break
            default:
                console.log("Using the default clock mode.")
                updateTime12hour()
                setInterval(updateTime12hour, 1)
        }
    } catch (error) {
        console.error(error)
        alert(`Oops, something went wrong while loading clock settings. This is not supposed to be happening! If you can reproduce this issue, report it here: https://github.com/spp-programming/SPPrep-New-Tab-Next/issues\n\n${error}`)
    }
}

async function loadStuff() {
    const runMigrationsTimeStart = performance.now()
    await runMigrations()
    performanceCounters.runMigrations = Number((performance.now() - runMigrationsTimeStart).toFixed(2))
    const everythingTimeStart = performance.now()
    handleFakeLinks()
    document.body.addEventListener("click", (event) => {
        if (event.target.matches(".refresh-link")) {
            // This is used for the popover when you click on the letter day, as well as the various toasts.
            // I don't want to real with adding/removing event listeners every time an element is created, so event delegation is used instead
            location.reload()
        }
    })
    const loadLetterDayTask = measureTask("loadLetterDay", loadLetterDay())
    const applyInternalConfigModeChangesTask = measureTask("applyInternalConfigModeChanges", applyInternalConfigModeChanges())
    const handleClockTask = measureTask("handleClock", handleClock())
    const loadLayoutSettingsTask = measureTask("loadLayoutSettings", loadLayoutSettings())
    const loadButtonSettingsTask = measureTask("loadButtonSettings", loadButtonSettings())
    const loadFontSettingsTask = measureTask("loadFontSettings", loadFontSettings())
    const loadBackgroundSettingsTask = measureTask("loadBackgroundSettings", loadBackgroundSettings())
    const loadBellScheduleSettingsTask = measureTask("loadBellScheduleSettings", loadBellScheduleSettings())
    Promise.allSettled([loadLetterDayTask, applyInternalConfigModeChangesTask, handleClockTask, loadLayoutSettingsTask, loadButtonSettingsTask, loadFontSettingsTask, loadBackgroundSettingsTask, loadBellScheduleSettingsTask]).then(() => {
        performanceCounters.everything = Number((performance.now() - everythingTimeStart).toFixed(2))
        console.log(performanceCounters)
    })
    const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]')
    const tooltipList = [...tooltipTriggerList].map(tooltipTriggerElement => new bootstrap.Tooltip(tooltipTriggerElement))
    handleTourButton()
    try {
        switch (`${Temporal.Now.plainDateISO().month}/${Temporal.Now.plainDateISO().day}`) {
            // Yes there are good reasons why I chose these specific dates.
            case "10/31":
                if ((await chrome.storage.local.get())["holidayFeature_halloweenYear"] === Temporal.Now.plainDateISO().year) {
                    break
                }
                chrome.storage.local.set({ holidayFeature_halloweenYear: Temporal.Now.plainDateISO().year })
                holidayToastMessage.innerHTML = "🎃 Happy Halloween from the Programming Club!<br>Going out? Please remember to stay safe!"
                bootstrap.Toast.getOrCreateInstance(holidayToast).show()
                break
            case "12/25":
                if ((await chrome.storage.local.get())["holidayFeature_christmasYear"] === Temporal.Now.plainDateISO().year) {
                    break
                }
                chrome.storage.local.set({ holidayFeature_christmasYear: Temporal.Now.plainDateISO().year })
                holidayToastMessage.innerHTML = "🎄 Merry Christmas from the Programming Club!"
                bootstrap.Toast.getOrCreateInstance(holidayToast).show()
                break
            case "1/1":
                if ((await chrome.storage.local.get())["holidayFeature_newYearYear"] === Temporal.Now.plainDateISO().year) {
                    break
                }
                chrome.storage.local.set({ holidayFeature_newYearYear: Temporal.Now.plainDateISO().year })
                holidayToastMessage.innerHTML = "🥳 Happy New Year from the Programming Club!"
                bootstrap.Toast.getOrCreateInstance(holidayToast).show()
                break
        }
    } catch (error) {
        // This isn't a critical feature and we don't want potential errors from breaking other extension functionality,
        // so catch any errors and print them to the console without stopping the rest of the scripts
        console.error(error)
    }
}

/**
 * This function is used to measure how load each loading task takes
 * @param {string} name Name of the task, used when setting the corresponding entry in `performanceCounters`
 * @param {Promise} task A task that returns a promise
 */
async function measureTask(name, task) {
    const timeStart = performance.now()
    try {
        await task
    } finally {
        const duration = performance.now() - timeStart
        if (performanceCounters[name] === null) {
            performanceCounters[name] = Number(duration.toFixed(2))
        }
    }
}

performanceCountersButton.addEventListener("click", (event) => {
    event.preventDefault()
    let message = `The task "everything" represents how long it took to load everything (except migrations). All other tasks except "runMigrations" are ran asynchronously, so adding up the runtime for those tasks won't result in the actual wall clock time for loading (the "everything" task serves that purpose instead)\n\n`
    Object.keys(performanceCounters).forEach(entry => {
        if (typeof performanceCounters[entry] === "number") {
            message = message.concat(`Task "${entry}" took ${performanceCounters[entry]} ms\n`)
            return
        }
        if (performanceCounters[entry] === null) {
            message = message.concat(`Task "${entry}" didn't finish yet\n`)
            return
        }
        message = message.concat(`Task "${entry}" has value of "${performanceCounters[entry]}"\n`)
    })
    alert(message)
})

sealElement.addEventListener("dblclick", () => {
    console.log("open passcode modal")
    openPasscodeDialog()
})

eventChannel.addEventListener("message", (event) => {
    if (event.data === "settings-changed") {
        bootstrap.Toast.getOrCreateInstance(refreshToast).show()
    }
})

loadStuff()