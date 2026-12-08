namespace Application.Wrappers
{
    public class RolesResponse
    {
        public string Id {  get; set; }
        public string Name { get; set; }
        public bool UserMatch { get; set; }
        public bool IsProtected { get; set; }
        public int UserCount { get; set; } = 0;
    }
}
