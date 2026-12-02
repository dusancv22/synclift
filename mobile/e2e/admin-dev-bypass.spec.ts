import { expect, test, type Page } from "@playwright/test";

const SEEDED_MONDAY_WORKOUT_ID = "90000000-0000-4000-8000-000000000001";

async function capture(page: Page, name: string) {
  await page.screenshot({ path: `e2e-artifacts/${name}.png`, fullPage: true });
}

test.describe("admin dev-bypass flow", () => {
  test("loads key admin and member screens on Expo web", async ({ page }) => {
    await page.goto("/profile");
    await expect(page.getByText("Dev Admin")).toBeVisible();
    await expect(page.getByText("Manage Workouts")).toBeVisible();
    await capture(page, "01-profile");

    await page.getByRole("link", { name: /Manage Workouts/i }).click();
    await expect(page.getByRole("heading", { name: "Admin Workouts" })).toBeVisible();
    await capture(page, "02-admin-workouts");

    await page.goto(`/admin/workouts/${SEEDED_MONDAY_WORKOUT_ID}`);
    await expect(page.getByText("LINKED EXERCISES")).toBeVisible();
    await capture(page, "03-admin-workout-detail");

    await page.getByText("Manage", { exact: true }).click();
    await expect(page.getByRole("heading", { name: "Manage Exercises" })).toBeVisible();
    await expect(page.getByText("Add Exercise", { exact: true })).toBeVisible();
    await capture(page, "04-manage-workout-exercises");

    await page.goBack();
    await expect(page.getByText("LINKED EXERCISES")).toBeVisible();

    await page.goto("/exercise/dev-ex-thrusters");
    await expect(page.getByText("Thrusters", { exact: true })).toBeVisible();
    await capture(page, "05-exercise-detail");

    await page.goto("/admin/review-ocr");
    await expect(page.getByRole("heading", { name: "Review OCR" })).toBeVisible();
    await capture(page, "06-ocr-review");

    await page.goto("/this-week");
    await expect(page.getByText("This Week", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Ponedeljak")).toBeVisible();
    await capture(page, "07-this-week");
  });

  test("covers the newer admin routes and member access guard", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Admin" })).toBeVisible();
    await expect(page.getByText("Needs Attention", { exact: true })).toBeVisible();
    await capture(page, "08-admin-dashboard");

    await page.goto("/admin/activity");
    await expect(page.getByRole("heading", { name: "Activity" })).toBeVisible();
    await capture(page, "09-admin-activity");

    await page.goto("/admin/imports");
    await expect(page.getByRole("heading", { name: "Import Runs" })).toBeVisible();
    await capture(page, "10-admin-imports");

    await page.goto("/admin/exercises");
    await expect(page.getByRole("heading", { name: "Exercise Library" })).toBeVisible();
    await capture(page, "11-admin-exercises");

    await page.goto("/profile/edit");
    await expect(page.getByRole("heading", { name: "Edit Profile" })).toBeVisible();
    await capture(page, "12-edit-profile");

    await page.goto("/story-uploads");
    await expect(page.getByRole("heading", { name: "Upload Stories" })).toBeVisible();
    await expect(page.getByText("Week Screenshots")).toBeVisible();
    await capture(page, "13-story-uploads");

    await page.goto("/profile/preferences");
    await expect(page.getByRole("heading", { name: "Preferences" })).toBeVisible();
    await capture(page, "14-preferences");

    await page.goto("/profile/account");
    await expect(page.getByRole("heading", { name: "Account" })).toBeVisible();
    await capture(page, "15-account-settings");

    await page.goto("/profile?devUser=member");
    await expect(page.getByText("Dev Member")).toBeVisible();
    await expect(page.getByText("Use member")).toBeVisible();
    await capture(page, "16-profile-member");

    await page.goto("/admin");
    await expect(page.getByText("Profile", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Dev Member")).toBeVisible();
    await capture(page, "17-member-admin-redirect");
  });
});
