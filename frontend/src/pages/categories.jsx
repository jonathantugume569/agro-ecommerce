import { ArrowRightIcon, TagIcon } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { useApp } from "../contexts/appContext";

function CategoriesPage() {
  const { categories, isInitializing } = useApp();

  return (
    <section className="m-4 flex flex-col gap-5">
      <header className="surface-container flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate-600">Browse marketplace</p>
          <h1 className="mt-1">Categories</h1>
        </div>
        <Link to="/" className="btn-secondary">
          Browse products <ArrowRightIcon />
        </Link>
      </header>

      {isInitializing && categories.length === 0 ? (
        <div className="surface-card p-6 text-sm text-slate-600">
          Loading product categories…
        </div>
      ) : categories.length === 0 ? (
        <div className="surface-card p-6 text-sm text-slate-600">
          No categories are available right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => (
            <article key={category.id} className="surface-card flex flex-col gap-4 p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <TagIcon size={20} />
                </span>
                <div>
                  <h2 className="text-lg">{category.name}</h2>
                  <p className="text-xs text-slate-500">
                    {(category.subcategories || []).length} subcategories
                  </p>
                </div>
              </div>
              <Link
                to={`/?category=${encodeURIComponent(category.slug)}`}
                className="btn-text justify-between border-t border-slate-200 pt-3"
              >
                View products <ArrowRightIcon />
              </Link>
              {(category.subcategories || []).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {category.subcategories.map((subcategory) => (
                    <Link
                      key={subcategory.id}
                      to={`/?category=${encodeURIComponent(subcategory.slug)}`}
                      className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
                    >
                      {subcategory.name}
                    </Link>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default CategoriesPage;
