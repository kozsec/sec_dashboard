fetch("./config/articles.json")
    .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
    })
    .then(articles => {
        const container = document.getElementById("article-list");
        const search = document.createElement("input");
        search.type = "search";
        search.className = "article-search";
        search.placeholder = "記事名・カテゴリ・キーワードで検索";
        search.setAttribute("aria-label", "記事を検索");
        const count = document.createElement("p");
        count.className = "article-count";
        const results = document.createElement("div");
        results.className = "article-tree";
        const commentStorageKey = "koz-article-catalog-comments-v1";

        function loadComments() {
            try {
                return JSON.parse(localStorage.getItem(commentStorageKey) || "{}");
            } catch {
                return {};
            }
        }

        function saveComment(article, value) {
            try {
                const comments = loadComments();
                comments[article.url] = value;
                localStorage.setItem(commentStorageKey, JSON.stringify(comments));
            } catch (error) {
                console.warn("Could not save article comment in this browser:", error);
            }
        }

        function createGroup(label, className) {
            const details = document.createElement("details");
            details.className = className;
            details.setAttribute("open", "");
            const summary = document.createElement("summary");
            summary.textContent = label;
            details.appendChild(summary);
            return details;
        }

        function appendArticle(parent, article) {
            const item = document.createElement("div");
            item.className = "article-tree-item";

            const main = document.createElement("div");
            main.className = "article-tree-item-main";
            const link = document.createElement("a");
            link.href = article.url;
            link.textContent = article.title;
            main.appendChild(link);

            const updated = document.createElement("span");
            updated.className = "article-updated";
            updated.textContent = `（最終更新：${article.last_updated || "未確認"}）`;
            main.appendChild(updated);
            item.appendChild(main);

            const comment = document.createElement("textarea");
            comment.className = "article-comment";
            comment.rows = 1;
            comment.placeholder = "コメント・確認メモ";
            comment.setAttribute("aria-label", `${article.title} のコメント`);
            comment.value = loadComments()[article.url] || "";
            comment.addEventListener("input", () => saveComment(article, comment.value));
            item.appendChild(comment);

            parent.appendChild(item);
        }

        function render() {
            const keyword = search.value.trim().toLocaleLowerCase("ja");
            const filtered = articles.filter(article => {
                const searchable = [
                    article.title, article.major_category,
                    article.middle_category, article.minor_category
                ].filter(Boolean).join(" ").toLocaleLowerCase("ja");
                return searchable.includes(keyword);
            });
            count.textContent = `${filtered.length} / ${articles.length} 件`;
            results.replaceChildren();
            if (!filtered.length) {
                const empty = document.createElement("p");
                empty.className = "article-empty";
                empty.textContent = "条件に一致する記事はありません。";
                results.appendChild(empty);
                return;
            }

            const domains = new Map();
            filtered.forEach(article => {
                const domain = article.major_category || "未分類";
                const middle = article.middle_category || "その他";
                const minor = article.minor_category || "";
                if (!domains.has(domain)) domains.set(domain, new Map());
                if (!domains.get(domain).has(middle)) domains.get(domain).set(middle, new Map());
                if (!domains.get(domain).get(middle).has(minor)) {
                    domains.get(domain).get(middle).set(minor, []);
                }
                domains.get(domain).get(middle).get(minor).push(article);
            });

            [...domains.keys()].sort((a, b) => a.localeCompare(b, "ja")).forEach(domain => {
                const heading = document.createElement("h1");
                heading.className = "article-domain-heading";
                heading.textContent = domain;
                results.appendChild(heading);

                [...domains.get(domain).keys()].sort((a, b) => a.localeCompare(b, "ja")).forEach(middle => {
                    const middleGroup = createGroup(middle, "article-middle");
                    const minorGroups = domains.get(domain).get(middle);
                    [...minorGroups.keys()].sort((a, b) => a.localeCompare(b, "ja")).forEach(minor => {
                        const items = minorGroups.get(minor).sort((a, b) => a.title.localeCompare(b.title, "ja"));
                        if (minor) {
                            const minorGroup = createGroup(minor, "article-minor");
                            items.forEach(article => appendArticle(minorGroup, article));
                            middleGroup.appendChild(minorGroup);
                        } else {
                            items.forEach(article => appendArticle(middleGroup, article));
                        }
                    });
                    results.appendChild(middleGroup);
                });
            });

            results.querySelectorAll("details").forEach(group => group.setAttribute("open", ""));
        }

        container.append(search, count, results);
        search.addEventListener("input", render);
        render();
    })
    .catch(error => {
        const message = document.createElement("p");
        message.className = "error";
        message.textContent = "記事一覧を読み込めませんでした。";
        document.getElementById("article-list").appendChild(message);
        console.error("Failed to load config/articles.json:", error);
    });
