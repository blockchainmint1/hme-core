"""The three approved ISK release variants; mining builds are private."""
MATRIX = (
    ('22.04', 'private', ()),
    ('22.04', 'public', ('--enable-feature=block-all-mining',)),
    ('24.04', 'public', ('--enable-feature=block-all-mining',)),
)


def build_flags(ubuntu, audience):
    for version, mode, flags in MATRIX:
        if (ubuntu, audience) == (version, mode):
            return flags
    raise ValueError('Unapproved release variant')