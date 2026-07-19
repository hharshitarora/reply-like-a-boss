resource "vercel_project" "reply_like_a_boss" {
  name      = "reply-like-a-boss"
  framework = "nextjs"
  git_repository = {
    type = "github"
    repo = "hharshitarora/reply-like-a-boss"
  }
}

resource "vercel_deployment" "production" {
  project_id = vercel_project.reply_like_a_boss.id
  production = true
}
