using System.Globalization;
using Umbraco.Cms.Core.Models.PublishedContent;

namespace Umbraco.Community.BlockPreview.Services
{
    /// <summary>
    /// Service for managing context culture.
    /// </summary>
    public class ContextCultureService
    {
        private readonly IVariationContextAccessor _variationContextAccessor;

        /// <summary>
        /// Initializes a new instance of the <see cref="ContextCultureService"/> class.
        /// </summary>
        /// <param name="variationContextAccessor">The variation context accessor.</param>
        public ContextCultureService(IVariationContextAccessor variationContextAccessor)
        {
            _variationContextAccessor = variationContextAccessor;
        }

        /// <summary>
        /// Sets the current formatting culture, UI culture, and Umbraco variation context.
        /// </summary>
        /// <param name="culture">The culture to set.</param>
        public void SetCulture(string culture)
        {
            if (!string.IsNullOrEmpty(culture))
            {
                var cultureInfo = CultureInfo.GetCultureInfo(culture);
                CultureInfo.CurrentCulture = cultureInfo;
                CultureInfo.CurrentUICulture = cultureInfo;
            }

            _variationContextAccessor.VariationContext = new VariationContext(culture);
        }
    }
}
