import type { Recipe } from '../types/recipe'

export function printRecipe(recipe: Recipe): void {
  const printWindow = window.open('', '_blank', 'width=800,height=600,scrollbars=yes')
  
  if (!printWindow) {
    console.warn('Could not open print window - popup blocked?')
    return
  }

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Print Recipe - ${recipe.title}</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
          line-height: 1.6;
          color: #333;
        }
        h1 {
          color: #2B8C5F;
          border-bottom: 3px solid #2B8C5F;
          padding-bottom: 10px;
        }
        .recipe-meta {
          display: flex;
          gap: 20px;
          margin: 20px 0;
          padding: 15px;
          background-color: #f8f9fa;
          border-radius: 8px;
        }
        .recipe-meta div {
          font-weight: 600;
        }
        .section {
          margin: 30px 0;
        }
        .section h2 {
          color: #23754F;
          margin-bottom: 15px;
        }
        .ingredients-list, .instructions-list {
          list-style: none;
          padding: 0;
        }
        .ingredients-list li {
          padding: 8px 0;
          border-bottom: 1px solid #eee;
        }
        .instructions-list li {
          padding: 12px 0;
          margin-bottom: 10px;
          counter-increment: step-counter;
          position: relative;
          padding-left: 40px;
        }
        .instructions-list {
          counter-reset: step-counter;
        }
        .instructions-list li:before {
          content: counter(step-counter);
          position: absolute;
          left: 0;
          top: 12px;
          background-color: #2B8C5F;
          color: white;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: bold;
        }
        .source {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #ddd;
          font-size: 14px;
          color: #666;
        }
        @media print {
          body {
            padding: 0;
          }
          .no-print {
            display: none;
          }
        }
      </style>
    </head>
    <body>
      <h1>${escapeHtml(recipe.title)}</h1>
      
      ${recipe.time || recipe.servings ? `
        <div class="recipe-meta">
          ${recipe.time?.prep ? `<div>Prep: ${escapeHtml(recipe.time.prep)}</div>` : ''}
          ${recipe.time?.cook ? `<div>Cook: ${escapeHtml(recipe.time.cook)}</div>` : ''}
          ${recipe.time?.total ? `<div>Total: ${escapeHtml(recipe.time.total)}</div>` : ''}
          ${recipe.servings ? `<div>Servings: ${escapeHtml(recipe.servings)}</div>` : ''}
        </div>
      ` : ''}

      <div class="section">
        <h2>Ingredients</h2>
        <ul class="ingredients-list">
          ${recipe.ingredients.map(ingredient => 
            `<li>${escapeHtml(ingredient)}</li>`
          ).join('')}
        </ul>
      </div>

      <div class="section">
        <h2>Instructions</h2>
        <ol class="instructions-list">
          ${recipe.instructions.map(instruction => 
            `<li>${escapeHtml(instruction)}</li>`
          ).join('')}
        </ol>
      </div>

      <div class="source">
        <strong>Source:</strong> ${escapeHtml(recipe.source)}<br>
        <small>Saved with RecipeClip</small>
      </div>

      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
            window.close();
          }, 250);
        };
      </script>
    </body>
    </html>
  `

  printWindow.document.write(html)
  printWindow.document.close()
}

function escapeHtml(text: string): string {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}