using System.Diagnostics.CodeAnalysis;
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
        /// <remarks>
        /// Call this from the method that renders. The .NET cultures flow down into awaited methods but not back
        /// out of them, so setting them in an awaited helper has no effect on its caller.
        /// </remarks>
        /// <param name="culture">
        /// The culture to set. The .NET cultures are left as they are when this is empty or not a culture name.
        /// </param>
        public void SetCulture(string culture)
        {
            if (!string.IsNullOrEmpty(culture) && TryGetCultureInfo(culture, out CultureInfo? cultureInfo))
            {
                CultureInfo.CurrentCulture = cultureInfo;
                CultureInfo.CurrentUICulture = cultureInfo;
            }

            _variationContextAccessor.VariationContext = new VariationContext(culture);
        }

        private static bool TryGetCultureInfo(string culture, [NotNullWhen(true)] out CultureInfo? cultureInfo)
        {
            try
            {
                cultureInfo = CultureInfo.GetCultureInfo(culture);
                return true;
            }
            catch (CultureNotFoundException)
            {
                cultureInfo = null;
                return false;
            }
        }
    }
}
