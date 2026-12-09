import assert from "node:assert/strict"
import { test } from "node:test"
import { welovedevLocation } from "./geo.ts"

test("a Normandy office wins over other French offices", () => {
  assert.equal(
    welovedevLocation([
      { lat: 48.8566, lng: 2.3522 },
      { lat: 49.1829, lng: -0.3707 },
    ]),
    "Normandie, France",
  )
})

test("Paris is France and Brussels, London, and Nantes are not Normandy", () => {
  assert.equal(welovedevLocation([{ lat: 48.8566, lng: 2.3522 }]), "France")
  assert.equal(welovedevLocation([{ lat: 47.2184, lng: -1.5536 }]), "France")
  assert.equal(welovedevLocation([{ lat: 50.6292, lng: 3.0573 }]), "France")
  assert.equal(welovedevLocation([{ lat: 50.8503, lng: 4.3517 }]), "other")
  assert.equal(welovedevLocation([{ lat: 51.5074, lng: -0.1278 }]), "other")
})
