"use client"

export interface GstConfig {
    enabled: boolean
    rate: number
}

const STORAGE_KEY_ENABLED = "bhogal_gst_enabled"
const STORAGE_KEY_RATE = "bhogal_gst_rate"
export const GST_EVENT_NAME = "bhogal_gst_settings_updated"

export function getGstSettings(): GstConfig {
    if (typeof window === "undefined") {
        return { enabled: true, rate: 18 }
    }
    const enabledVal = localStorage.getItem(STORAGE_KEY_ENABLED)
    const rateVal = localStorage.getItem(STORAGE_KEY_RATE)

    return {
        enabled: enabledVal === null ? true : enabledVal === "true",
        rate: rateVal ? parseFloat(rateVal) || 18 : 18,
    }
}

export function saveGstSettings(enabled: boolean, rate: number): void {
    if (typeof window === "undefined") return
    localStorage.setItem(STORAGE_KEY_ENABLED, String(enabled))
    localStorage.setItem(STORAGE_KEY_RATE, String(rate))
    window.dispatchEvent(new Event(GST_EVENT_NAME))
}
