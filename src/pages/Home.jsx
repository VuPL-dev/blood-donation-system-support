import { useState, useEffect } from 'react';

const Home = () => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchArticles = async () => {
      try {
        const response = await fetch('/api/articles');
        const data = await response.json();
        setArticles(data);
      } catch (err) {
        setError('Failed to load articles');
        console.error('Error fetching articles:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchArticles();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center text-red-600 p-4">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-800 mb-4">
          Welcome to Blood Donation System
        </h1>
        <p className="text-lg text-gray-600">
          Join us in saving lives through blood donation
        </p>
      </div>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6">Latest Articles</h2>
        {articles.length === 0 ? (
          <p className="text-center text-gray-600">No articles available.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {articles.map((article) => (
              <article
                key={article.id}
                className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
              >
                <div className="p-6">
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">
                    {article.title}
                  </h3>
                  <p className="text-gray-600 mb-4">{article.content}</p>
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>Category: {article.category}</span>
                    <span>Author: {article.author}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="text-center bg-red-50 rounded-lg p-8 mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 mb-4">
          Why Donate Blood?
        </h2>
        <div className="grid gap-6 md:grid-cols-3 text-left">
          <div className="p-4">
            <h3 className="font-semibold text-red-600 mb-2">Save Lives</h3>
            <p className="text-gray-600">
              Your blood donation can save up to 3 lives in emergency situations.
            </p>
          </div>
          <div className="p-4">
            <h3 className="font-semibold text-red-600 mb-2">Regular Need</h3>
            <p className="text-gray-600">
              Blood is needed every 2 seconds for surgeries, cancer treatments, and emergencies.
            </p>
          </div>
          <div className="p-4">
            <h3 className="font-semibold text-red-600 mb-2">Health Benefits</h3>
            <p className="text-gray-600">
              Regular blood donation can help reduce the risk of certain health conditions.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home; 